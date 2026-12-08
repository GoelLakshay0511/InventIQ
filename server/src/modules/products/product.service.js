const Product = require('./product.model');
const Distributor = require('../distributors/distributor.model');
const SalesLog = require('../sales/sales.model');
const mongoose = require('mongoose');

const DEFAULT_LIMIT = 50;
const DEFAULT_PAGE = 1;

/**
 * Get a paginated list of products for a user.
 * Optional filters: category, isTopSeller.
 */
async function getProducts(userId, query = {}) {
  const { category, isTopSeller, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = query;

  const filter = { userId, isActive: true };
  if (category) filter.category = category;
  if (isTopSeller !== undefined) filter.isTopSeller = isTopSeller === 'true' || isTopSeller === true;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('distributorId', 'name phone deliveryDays')
      .sort({ name: 1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / parseInt(limit)),
    },
  };
}

/**
 * Return top 25 best-selling products for a user.
 */
async function getTopSellers(userId) {
  return Product.find({ userId, isActive: true, isTopSeller: true })
    .populate('distributorId', 'name phone')
    .limit(25)
    .sort({ name: 1 });
}

/**
 * Create a new product for the user.
 */
async function createProduct(userId, data) {
  const trimmedName = (data.name || '').trim();
  if (!trimmedName) {
    const err = new Error('Product name is required');
    err.statusCode = 400;
    throw err;
  }

  // Prevent duplicate product names (case-insensitive) under the SAME distributor
  const escapedName = trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const duplicateQuery = {
    userId,
    isActive: true,
    name: { $regex: new RegExp(`^${escapedName}$`, 'i') },
  };
  if (data.distributorId && data.distributorId !== '' && data.distributorId !== 'null') {
    duplicateQuery.distributorId = data.distributorId;
  }
  const existingProduct = await Product.findOne(duplicateQuery);

  if (existingProduct) {
    const err = new Error(`Product "${trimmedName}" already exists under this distributor.`);
    err.statusCode = 409;
    throw err;
  }

  const productData = { ...data, name: trimmedName, userId };

  // Strip empty or invalid distributorId to avoid Mongoose ObjectId CastError
  if (!productData.distributorId || productData.distributorId === '' || productData.distributorId === 'null') {
    delete productData.distributorId;
  }

  // Ensure numeric constraints are respected
  if (productData.packSize !== undefined) {
    productData.packSize = Math.max(1, Number(productData.packSize) || 1);
  }
  if (productData.currentStock !== undefined) {
    productData.currentStock = Math.max(0, Number(productData.currentStock) || 0);
  }
  if (productData.reorderPoint !== undefined) {
    productData.reorderPoint = Math.max(0, Number(productData.reorderPoint) || 0);
  }
  if (productData.costPrice !== undefined && productData.costPrice !== '' && productData.costPrice !== null) {
    productData.costPrice = Number(productData.costPrice);
  } else {
    delete productData.costPrice;
  }
  if (productData.sellingPrice !== undefined && productData.sellingPrice !== '' && productData.sellingPrice !== null) {
    productData.sellingPrice = Number(productData.sellingPrice);
  } else {
    delete productData.sellingPrice;
  }

  // Initialize batch if starting stock > 0
  if ((productData.currentStock || 0) > 0 && (!productData.batches || productData.batches.length === 0)) {
    productData.batches = [
      {
        batchNumber: data.batchNumber || 'OPENING-STOCK',
        quantity: productData.currentStock,
        expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
        receivedAt: new Date(),
        costPrice: productData.costPrice,
      },
    ];
  }
  delete productData.batchNumber;
  delete productData.expiryDate;

  const product = await Product.create(productData);
  return product;
}

/**
 * Update an existing product. Always scoped to the calling user.
 */
async function updateProduct(userId, id, data) {
  const updateData = { ...data };

  if (updateData.name && updateData.name.trim()) {
    const trimmedName = updateData.name.trim();
    const escapedName = trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    let targetDistributorId = updateData.distributorId;
    if (targetDistributorId === undefined) {
      const current = await Product.findById(id).select('distributorId');
      targetDistributorId = current?.distributorId;
    }

    const duplicateQuery = {
      userId,
      isActive: true,
      _id: { $ne: id },
      name: { $regex: new RegExp(`^${escapedName}$`, 'i') },
    };
    if (targetDistributorId && targetDistributorId !== 'null') {
      duplicateQuery.distributorId = targetDistributorId;
    }

    const duplicate = await Product.findOne(duplicateQuery);
    if (duplicate) {
      const err = new Error(`Another product named "${trimmedName}" already exists under this distributor.`);
      err.statusCode = 409;
      throw err;
    }
    updateData.name = trimmedName;
  }

  // Strip or set null for empty distributorId to prevent CastError
  if (updateData.distributorId === '' || updateData.distributorId === 'null' || !updateData.distributorId) {
    updateData.distributorId = null;
  }

  if (updateData.packSize !== undefined) {
    updateData.packSize = Math.max(1, Number(updateData.packSize) || 1);
  }
  if (updateData.costPrice !== undefined && (updateData.costPrice === '' || updateData.costPrice === null)) {
    delete updateData.costPrice;
  }
  if (updateData.sellingPrice !== undefined && (updateData.sellingPrice === '' || updateData.sellingPrice === null)) {
    delete updateData.sellingPrice;
  }

  // Keep batch quantities synchronized if currentStock is adjusted manually via Edit / +1 / -1
  if (updateData.currentStock !== undefined && updateData.batches === undefined) {
    const targetStock = Math.max(0, Number(updateData.currentStock) || 0);
    updateData.currentStock = targetStock;

    const currentDoc = await Product.findOne({ _id: id, userId, isActive: true });
    if (!currentDoc) {
      const err = new Error('Product not found');
      err.statusCode = 404;
      throw err;
    }

    if (Array.isArray(currentDoc.batches) && currentDoc.batches.length > 0) {
      const batchSum = currentDoc.batches.reduce((sum, b) => sum + (b.quantity || 0), 0);
      const delta = targetStock - batchSum;

      if (delta < 0) {
        // Deduct reduction in FEFO order (earliest expiry first)
        let toDeduct = Math.abs(delta);
        const sorted = currentDoc.batches
          .map((b) => (b.toObject ? b.toObject() : { ...b }))
          .sort((a, b) => {
            if (a.expiryDate && b.expiryDate) return new Date(a.expiryDate) - new Date(b.expiryDate);
            if (a.expiryDate) return -1;
            if (b.expiryDate) return 1;
            return new Date(a.receivedAt || 0) - new Date(b.receivedAt || 0);
          });
        for (const b of sorted) {
          if (toDeduct <= 0) break;
          if ((b.quantity || 0) <= 0) continue;
          const take = Math.min(b.quantity, toDeduct);
          b.quantity -= take;
          toDeduct -= take;
        }
        updateData.batches = sorted.filter((b) => b.quantity > 0);
      } else if (delta > 0) {
        // Add manual increment to existing OPENING-STOCK or a MANUAL-ADJUST batch
        const nextBatches = currentDoc.batches.map((b) => (b.toObject ? b.toObject() : { ...b }));
        const opening = nextBatches.find((b) => b.batchNumber === 'OPENING-STOCK');
        if (opening) {
          opening.quantity += delta;
        } else {
          nextBatches.push({
            batchNumber: 'MANUAL-ADJUST',
            quantity: delta,
            expiryDate: null,
            receivedAt: new Date(),
            costPrice: currentDoc.costPrice,
          });
        }
        updateData.batches = nextBatches;
      }
    }
  }

  const product = await Product.findOneAndUpdate(
    { _id: id, userId, isActive: true },
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate('distributorId', 'name phone deliveryDays');

  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }
  return product;
}

/**
 * Soft-delete a product (sets isActive: false).
 * Never hard-deletes so historical sales data stays intact.
 */
async function deleteProduct(userId, id) {
  const product = await Product.findOneAndUpdate(
    { _id: id, userId, isActive: true },
    { $set: { isActive: false } },
    { new: true }
  );

  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }
  return product;
}

/**
 * Analyze dead stock and calculate trapped working capital.
 * Items with <= 3 units sold in the last 30 days and stock > 0.
 */
async function getDeadStock(userId) {
  const products = await Product.find({ userId, isActive: true, currentStock: { $gt: 0 } }).populate('distributorId', 'name phone');
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const uId = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;

  const recentSales = await SalesLog.aggregate([
    {
      $match: {
        userId: uId,
        date: { $gte: thirtyDaysAgo }
      }
    },
    {
      $group: {
        _id: '$productId',
        totalSold: { $sum: '$quantitySold' }
      }
    }
  ]);

  const salesMap = {};
  for (const s of recentSales) {
    if (s._id) salesMap[s._id.toString()] = s.totalSold;
  }

  const deadStockItems = [];
  let totalTrappedCapital = 0;

  for (const p of products) {
    const soldIn30d = salesMap[p._id.toString()] || 0;
    if (soldIn30d <= 3) {
      const trappedCash = Math.round(p.currentStock * (p.costPrice || 0));
      totalTrappedCapital += trappedCash;
      deadStockItems.push({
        _id: p._id,
        name: p.name,
        brand: p.brand,
        category: p.category,
        currentStock: p.currentStock,
        unit: p.unit,
        costPrice: p.costPrice,
        soldIn30d,
        trappedCash,
        distributorName: p.distributorId?.name || 'Unknown',
        recommendation: soldIn30d === 0 ? 'Dead stock — stop reordering and bundle discount' : 'Slow mover — avoid bulk restock',
      });
    }
  }

  deadStockItems.sort((a, b) => b.trappedCash - a.trappedCash);

  return {
    totalTrappedCapital,
    count: deadStockItems.length,
    items: deadStockItems,
  };
}

/**
 * Add stock as a batch onto a Product document (creating OPENING-STOCK for any legacy unbatched stock).
 */
function addStockBatch(product, { quantity, batchNumber, expiryDate, costPrice, invoiceNumber, supplierName }) {
  const qty = Number(quantity);
  if (!qty || qty <= 0) return;

  if (!Array.isArray(product.batches)) product.batches = [];

  // Preserve any legacy unbatched currentStock as OPENING-STOCK before adding new batch
  const existingBatchSum = product.batches.reduce((sum, b) => sum + (b.quantity || 0), 0);
  const unbatched = Math.max(0, (product.currentStock || 0) - existingBatchSum);
  if (unbatched > 0) {
    product.batches.push({
      batchNumber: 'OPENING-STOCK',
      quantity: unbatched,
      expiryDate: null,
      receivedAt: product.createdAt || new Date(),
      costPrice: product.costPrice,
    });
  }

  const parsedExpiry = expiryDate ? new Date(expiryDate) : null;
  const expiryKey = parsedExpiry && !isNaN(parsedExpiry.getTime()) ? parsedExpiry.toISOString().split('T')[0] : null;
  const cleanBatchNo = (batchNumber || '').trim() || `B-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`;

  // Merge into existing batch only if BOTH batchNumber and expiryDate match
  const matchingBatch = product.batches.find((b) => {
    const bExp = b.expiryDate ? new Date(b.expiryDate).toISOString().split('T')[0] : null;
    return b.batchNumber === cleanBatchNo && bExp === expiryKey;
  });

  if (matchingBatch) {
    matchingBatch.quantity += qty;
    if (costPrice && Number(costPrice) > 0) matchingBatch.costPrice = Number(costPrice);
  } else {
    product.batches.push({
      batchNumber: cleanBatchNo,
      quantity: qty,
      expiryDate: expiryKey ? new Date(expiryKey) : null,
      receivedAt: new Date(),
      costPrice: costPrice && Number(costPrice) > 0 ? Number(costPrice) : product.costPrice,
      invoiceNumber: invoiceNumber || undefined,
      supplierName: supplierName || undefined,
    });
  }

  if (costPrice && Number(costPrice) > 0) {
    product.costPrice = Number(costPrice);
  }

  product.currentStock = product.batches.reduce((sum, b) => sum + (b.quantity || 0), 0);
}

/**
 * Compute batch-wise expiry alerts across all active products.
 * Classifies each batch with expiryDate into: expired, critical (<=7d), warning (<=15d), upcoming (<=withinDays).
 */
async function getExpiryAlerts(userId, withinDays = 30) {
  const products = await Product.find({
    userId,
    isActive: true,
    'batches.0': { $exists: true },
  }).populate('distributorId', 'name phone');

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const alerts = [];
  let expiredCount = 0;
  let criticalCount = 0;
  let warningCount = 0;
  let upcomingCount = 0;
  let totalAtRiskValue = 0;

  for (const p of products) {
    for (const b of p.batches || []) {
      if (!b.expiryDate || (b.quantity || 0) <= 0) continue;

      const exp = new Date(b.expiryDate);
      exp.setUTCHours(0, 0, 0, 0);
      const daysLeft = Math.ceil((exp.getTime() - today.getTime()) / 86400000);

      if (daysLeft > withinDays) continue;

      let status = 'upcoming';
      if (daysLeft < 0) {
        status = 'expired';
        expiredCount += 1;
      } else if (daysLeft <= 7) {
        status = 'critical';
        criticalCount += 1;
      } else if (daysLeft <= 15) {
        status = 'warning';
        warningCount += 1;
      } else {
        upcomingCount += 1;
      }

      const unitCost = b.costPrice || p.costPrice || 0;
      const atRiskValue = Math.round(b.quantity * unitCost);
      totalAtRiskValue += atRiskValue;

      alerts.push({
        productId: p._id,
        productName: p.name,
        category: p.category,
        unit: p.unit || 'unit',
        batchId: b._id,
        batchNumber: b.batchNumber,
        quantity: b.quantity,
        expiryDate: b.expiryDate,
        daysLeft,
        status,
        atRiskValue,
        supplierName: b.supplierName || p.distributorId?.name || null,
      });
    }
  }

  alerts.sort((a, b) => a.daysLeft - b.daysLeft);

  return {
    summary: {
      totalAlerts: alerts.length,
      expiredCount,
      criticalCount,
      warningCount,
      upcomingCount,
      totalAtRiskValue,
    },
    alerts,
  };
}

/**
 * Discard / write-off a specific batch (e.g., expired or damaged stock) and sync currentStock.
 */
async function discardBatch(userId, productId, batchId) {
  const product = await Product.findOne({ _id: productId, userId, isActive: true });
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  const beforeLen = product.batches.length;
  product.batches = product.batches.filter((b) => b._id.toString() !== batchId.toString());
  if (product.batches.length === beforeLen) {
    const err = new Error('Batch not found');
    err.statusCode = 404;
    throw err;
  }

  product.currentStock = product.batches.reduce((sum, b) => sum + (b.quantity || 0), 0);
  await product.save();
  return product;
}

/**
 * Assign or update batchNumber & expiryDate for unbatched/original stock of a product.
 */
async function assignOpeningBatch(userId, productId, { batchNumber, expiryDate }) {
  const product = await Product.findOne({ _id: productId, userId, isActive: true });
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  const batchSum = (product.batches || []).reduce((sum, b) => sum + (b.quantity || 0), 0);
  const unbatched = Math.max(0, (product.currentStock || 0) - batchSum);

  if (unbatched <= 0 && product.batches.length === 0) {
    const err = new Error('No stock available to assign batch');
    err.statusCode = 400;
    throw err;
  }

  const cleanBatch = (batchNumber || '').trim() || 'ORIG-01';
  const exp = expiryDate ? new Date(expiryDate) : null;

  if (unbatched > 0) {
    product.batches.push({
      batchNumber: cleanBatch,
      quantity: unbatched,
      expiryDate: exp && !isNaN(exp.getTime()) ? exp : null,
      receivedAt: product.createdAt || new Date(),
      costPrice: product.costPrice,
    });
  }

  product.currentStock = product.batches.reduce((sum, b) => sum + (b.quantity || 0), 0);
  await product.save();
  return product;
}

module.exports = {
  getProducts,
  getTopSellers,
  getDeadStock,
  getExpiryAlerts,
  addStockBatch,
  assignOpeningBatch,
  discardBatch,
  createProduct,
  updateProduct,
  deleteProduct,
};
