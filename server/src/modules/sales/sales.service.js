const mongoose = require('mongoose');
const SalesLog = require('./sales.model');
const Product = require('../products/product.model');

/**
 * Sort batches in FEFO order (First Expired, First Out).
 * Dated batches come first sorted by earliest expiryDate;
 * undated batches (e.g. legacy opening stock) follow in FIFO order.
 */
function sortBatchesFEFO(batches) {
  return [...batches].sort((a, b) => {
    if (a.expiryDate && b.expiryDate) {
      const diff = new Date(a.expiryDate) - new Date(b.expiryDate);
      if (diff !== 0) return diff;
    } else if (a.expiryDate && !b.expiryDate) {
      return -1;
    } else if (!a.expiryDate && b.expiryDate) {
      return 1;
    }
    return new Date(a.receivedAt || 0) - new Date(b.receivedAt || 0);
  });
}

/**
 * Batch insert sales log entries and deduct stock using FEFO (First Expired, First Out).
 * @param {string} userId
 * @param {Array<{productId, quantitySold, date, source}>} entries
 */
async function batchLogSales(userId, entries) {
  if (!entries || entries.length === 0) {
    const err = new Error('No sales entries provided');
    err.statusCode = 400;
    throw err;
  }

  // Group entries by productId so we load & save each Product once
  const productIds = [...new Set(entries.map((e) => e.productId.toString()))];
  const products = await Product.find({ _id: { $in: productIds }, userId });
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const docs = [];

  for (const e of entries) {
    const pid = e.productId.toString();
    const product = productMap.get(pid);
    const qtyToSell = Number(e.quantitySold) || 0;
    const batchDeductions = [];

    if (product && qtyToSell > 0) {
      if (product.batches && product.batches.length > 0) {
        // Account for any legacy unbatched stock before FEFO deduction
        const batchSum = product.batches.reduce((sum, b) => sum + (b.quantity || 0), 0);
        const unbatched = Math.max(0, (product.currentStock || 0) - batchSum);
        if (unbatched > 0) {
          product.batches.push({
            batchNumber: 'OPENING-STOCK',
            quantity: unbatched,
            expiryDate: null,
            receivedAt: product.createdAt || new Date(),
          });
        }

        const sorted = sortBatchesFEFO(product.batches);
        let remaining = qtyToSell;

        for (const batch of sorted) {
          if (remaining <= 0) break;
          if ((batch.quantity || 0) <= 0) continue;
          const take = Math.min(batch.quantity, remaining);
          batch.quantity -= take;
          remaining -= take;
          batchDeductions.push({
            batchNumber: batch.batchNumber,
            quantity: take,
            expiryDate: batch.expiryDate || null,
          });
        }

        product.batches = sorted.filter((b) => b.quantity > 0);
        product.currentStock = product.batches.reduce((sum, b) => sum + b.quantity, 0);
      } else {
        product.currentStock = Math.max(0, (product.currentStock || 0) - qtyToSell);
      }
    }

    docs.push({
      userId,
      productId: e.productId,
      quantitySold: qtyToSell,
      date: e.date ? new Date(e.date) : new Date(),
      source: e.source || 'manual',
      batchDeductions,
    });
  }

  // Persist updated product stocks & batches
  await Promise.all(
    Array.from(productMap.values()).map((p) => p.save())
  );

  const inserted = await SalesLog.insertMany(docs, { ordered: false });
  return inserted;
}

/**
 * Retrieve sales history with optional filters.
 * @param {string} userId
 * @param {{ productId?, from?, to?, limit? }} options
 */
async function getSalesHistory(userId, { productId, from, to, limit = 100 } = {}) {
  const filter = { userId };

  if (productId) filter.productId = productId;

  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }

  const logs = await SalesLog.find(filter)
    .populate('productId', 'name unit category sellingPrice costPrice')
    .sort({ date: -1 })
    .limit(parseInt(limit));

  return logs;
}

/**
 * Aggregate total sales for a given date grouped by product.
 * @param {string} userId
 * @param {string|Date} date - ISO date string or Date object
 */
async function getDailySalesSummary(userId, date) {
  const targetDate = new Date(date);
  // Build start/end of the target day in UTC
  const start = new Date(targetDate);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(targetDate);
  end.setUTCHours(23, 59, 59, 999);

  const summary = await SalesLog.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$productId',
        totalQuantitySold: { $sum: '$quantitySold' },
        entries: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: 'products',
        localField: '_id',
        foreignField: '_id',
        as: 'product',
      },
    },
    { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        productId: '$_id',
        productName: '$product.name',
        category: '$product.category',
        unit: '$product.unit',
        totalQuantitySold: 1,
        entries: 1,
      },
    },
    { $sort: { totalQuantitySold: -1 } },
  ]);

  return summary;
}

module.exports = { batchLogSales, getSalesHistory, getDailySalesSummary };
