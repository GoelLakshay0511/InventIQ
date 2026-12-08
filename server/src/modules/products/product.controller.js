const productService = require('./product.service');
const { sendSuccess, sendError } = require('../../utils/apiResponse');

/**
 * GET /api/products
 * Supports query params: category, isTopSeller, page, limit
 */
async function getProducts(req, res, next) {
  try {
    const result = await productService.getProducts(req.user.id, req.query);
    return sendSuccess(res, result, 'Products retrieved');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/top-sellers
 */
async function getTopSellers(req, res, next) {
  try {
    const products = await productService.getTopSellers(req.user.id);
    return sendSuccess(res, { products }, 'Top sellers retrieved');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/dead-stock
 */
async function getDeadStock(req, res, next) {
  try {
    const deadStock = await productService.getDeadStock(req.user.id);
    return sendSuccess(res, deadStock, 'Dead stock analysis retrieved');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/expiry-alerts
 */
async function getExpiryAlerts(req, res, next) {
  try {
    const days = parseInt(req.query.days, 10) || 30;
    const result = await productService.getExpiryAlerts(req.user.id, days);
    return sendSuccess(res, result, 'Expiry alerts retrieved');
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/products/:id/batches/:batchId
 */
async function discardBatch(req, res, next) {
  try {
    const product = await productService.discardBatch(req.user.id, req.params.id, req.params.batchId);
    return sendSuccess(res, { product }, 'Batch discarded and stock updated');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products/:id/batches/opening
 */
async function assignOpeningBatch(req, res, next) {
  try {
    const { batchNumber, expiryDate } = req.body;
    const product = await productService.assignOpeningBatch(req.user.id, req.params.id, { batchNumber, expiryDate });
    return sendSuccess(res, { product }, 'Batch & expiry assigned to original stock');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products
 */
async function createProduct(req, res, next) {
  try {
    const product = await productService.createProduct(req.user.id, req.body);
    return sendSuccess(res, { product }, 'Product created', 201);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/products/:id
 */
async function updateProduct(req, res, next) {
  try {
    const product = await productService.updateProduct(req.user.id, req.params.id, req.body);
    return sendSuccess(res, { product }, 'Product updated');
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/products/:id
 */
async function deleteProduct(req, res, next) {
  try {
    await productService.deleteProduct(req.user.id, req.params.id);
    return sendSuccess(res, null, 'Product deleted');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products/restock/ocr
 * Parses an uploaded invoice image using real Tesseract OCR (or text / preset)
 * and matches items + batch/expiry info to inventory for restocking.
 */
async function scanInvoiceOCR(req, res, next) {
  try {
    const Product = require('./product.model');
    const Distributor = require('../distributors/distributor.model');
    const ocrService = require('../../services/ocr.service');

    const [userProducts, userDistributors] = await Promise.all([
      Product.find({ userId: req.user.id, isActive: true }),
      Distributor.find({ userId: req.user.id, isActive: true }),
    ]);

    const preset = req.body.preset;
    const defaultExpiry = (daysAhead) => {
      const d = new Date();
      d.setDate(d.getDate() + daysAhead);
      return d.toISOString().split('T')[0];
    };

    // Standard Kirana wholesale invoice templates for 1-click demo
    const presets = {
      sharma: {
        invoiceNumber: 'INV-SB-4091',
        supplierName: 'Sharma Brothers Wholesale Distributors',
        date: new Date().toISOString().split('T')[0],
        rawItems: [
          { name: 'Fortune Sunflower Oil 1L', qty: 24, rate: 115, batchNumber: 'SB-OIL-26', expiryDate: defaultExpiry(180) },
          { name: 'Parle-G 100g', qty: 48, rate: 5, batchNumber: 'SB-PG-11', expiryDate: defaultExpiry(120) },
          { name: 'Maggi Noodles 70g', qty: 48, rate: 12, batchNumber: 'SB-MG-04', expiryDate: defaultExpiry(90) },
          { name: 'Lifebuoy Soap 100g', qty: 24, rate: 22, batchNumber: 'SB-LB-09', expiryDate: defaultExpiry(365) },
          { name: 'Colgate 200g', qty: 20, rate: 50, batchNumber: 'SB-CG-18', expiryDate: defaultExpiry(300) },
          { name: 'Genda Phool', qty: 20, rate: 15, batchNumber: 'SB-GP-02', expiryDate: null },
        ],
      },
      dairy: {
        invoiceNumber: 'INV-MD-8812',
        supplierName: 'Mumbai Dairy Supplies',
        date: new Date().toISOString().split('T')[0],
        rawItems: [
          { name: 'Amul Full Cream Milk 1L', qty: 30, rate: 60, batchNumber: 'MD-MLK-01', expiryDate: defaultExpiry(4) },
          { name: 'Amul Butter 100g', qty: 20, rate: 50, batchNumber: 'MD-BTR-07', expiryDate: defaultExpiry(45) },
          { name: 'Mother Dairy Curd 500g', qty: 12, rate: 38, batchNumber: 'MD-CRD-03', expiryDate: defaultExpiry(6) },
          { name: 'Frooti 200ml', qty: 48, rate: 10, batchNumber: 'MD-FRT-19', expiryDate: defaultExpiry(90) },
          { name: 'Bisleri 1L', qty: 24, rate: 18, batchNumber: 'MD-BSL-22', expiryDate: defaultExpiry(180) },
        ],
      },
    };

    let invoiceMeta = {
      invoiceNumber: `INV-OCR-${Date.now().toString().slice(-5)}`,
      supplierName: 'Wholesale Supplier',
      date: new Date().toISOString().split('T')[0],
    };
    let detectedLines = [];
    let rawOcrText = '';
    let ocrConfidence = null;
    let ocrEngine = 'tesseract.js';

    if (preset && presets[preset]) {
      invoiceMeta = presets[preset];
      detectedLines = invoiceMeta.rawItems;
      ocrEngine = 'demo-preset';
    } else if (req.file) {
      const mime = (req.file.mimetype || '').toLowerCase();
      const origName = (req.file.originalname || '').toLowerCase();
      const isImage = mime.startsWith('image/') || /\.(png|jpe?g|webp|bmp|tiff?)$/i.test(origName);
      const isText = mime.startsWith('text/') || /\.(txt|csv)$/i.test(origName);

      if (isImage) {
        const ocrResult = await ocrService.extractTextFromImageBuffer(req.file.buffer);
        rawOcrText = ocrResult.text;
        ocrConfidence = ocrResult.confidence;
        invoiceMeta = ocrService.extractInvoiceMetadata(rawOcrText, userDistributors);
        detectedLines = ocrService.parseInvoiceLines(rawOcrText, userProducts);
      } else if (isText) {
        rawOcrText = req.file.buffer.toString('utf8');
        ocrEngine = 'text-parser';
        invoiceMeta = ocrService.extractInvoiceMetadata(rawOcrText, userDistributors);
        detectedLines = ocrService.parseInvoiceLines(rawOcrText, userProducts);
      } else {
        return sendError(
          res,
          'Unsupported file format for OCR. Please upload a PNG, JPG, WEBP image or TXT invoice.',
          400
        );
      }
    } else if (req.body.invoiceText && req.body.invoiceText.trim().length > 0) {
      rawOcrText = req.body.invoiceText;
      ocrEngine = 'text-parser';
      invoiceMeta = ocrService.extractInvoiceMetadata(rawOcrText, userDistributors);
      detectedLines = ocrService.parseInvoiceLines(rawOcrText, userProducts);
    } else {
      return sendError(res, 'Please upload an invoice image or select a demo preset.', 400);
    }

    // Match detected invoice lines against user's inventory
    const matchedItems = [];
    const unmatchedItems = [];
    const defaultBatchNo = `B-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`;

    for (const line of detectedLines) {
      const product = ocrService.findBestProductMatch(line.name, userProducts);

      if (product) {
        matchedItems.push({
          productId: product._id,
          productName: product.name,
          category: product.category,
          quantityReceived: line.qty,
          unit: product.unit || 'units',
          packSize: product.packSize || 1,
          cartons: Math.ceil(line.qty / (product.packSize || 1)),
          currentStock: product.currentStock,
          newStock: product.currentStock + line.qty,
          unitCost: line.rate || product.costPrice || 0,
          subtotal: line.qty * (line.rate || product.costPrice || 0),
          batchNumber: line.batchNumber || defaultBatchNo,
          expiryDate: line.expiryDate || '',
        });
      } else {
        unmatchedItems.push(line);
      }
    }

    const totalAmount = matchedItems.reduce((sum, item) => sum + item.subtotal, 0);
    const totalUnits = matchedItems.reduce((sum, item) => sum + item.quantityReceived, 0);

    return sendSuccess(res, {
      invoiceNumber: invoiceMeta.invoiceNumber,
      supplierName: invoiceMeta.supplierName,
      date: invoiceMeta.date,
      items: matchedItems,
      unmatched: unmatchedItems,
      totalUnits,
      totalAmount,
      rawOcrText,
      ocrConfidence,
      ocrEngine,
    }, 'Invoice scanned successfully via OCR');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products/restock/confirm
 * Commits wholesale invoice restock: creates/updates batch-wise stock and increments currentStock.
 */
async function confirmRestock(req, res, next) {
  try {
    const { items, supplierName, invoiceNumber } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return sendError(res, 'items must be a non-empty array', 400);
    }

    const Product = require('./product.model');
    const updatedProducts = [];

    for (const item of items) {
      if (!item.productId || !item.quantityReceived || item.quantityReceived <= 0) continue;

      const product = await Product.findOne({ _id: item.productId, userId: req.user.id });
      if (!product) continue;

      productService.addStockBatch(product, {
        quantity: Number(item.quantityReceived),
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate || null,
        costPrice: item.unitCost,
        invoiceNumber,
        supplierName,
      });

      await product.save();
      updatedProducts.push(product);
    }

    // Auto-update distributor delivery scorecard if supplier matches
    let distributorUpdated = null;
    if (supplierName) {
      try {
        const Distributor = require('../distributors/distributor.model');
        const escaped = supplierName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const distributor = await Distributor.findOne({
          userId: req.user.id,
          isActive: true,
          name: { $regex: new RegExp(escaped, 'i') },
        });
        if (distributor) {
          const days = req.body.turnaroundDays ? Number(req.body.turnaroundDays) : (distributor.deliveryDays || 2);
          distributor.recordDelivery(days, `Invoice OCR Restock: ${invoiceNumber || 'Direct'}`);
          await distributor.save();
          distributorUpdated = distributor;
        }
      } catch {
        // non-blocking
      }
    }

    const distNote = distributorUpdated ? ` · Scorecard updated for ${distributorUpdated.name} (${distributorUpdated.effectiveLeadTime}d turnaround)` : '';
    return sendSuccess(res, {
      restockedCount: updatedProducts.length,
      supplierName: supplierName || 'Wholesale Supplier',
      invoiceNumber: invoiceNumber || 'RESTOCK-' + Date.now(),
      products: updatedProducts,
      distributor: distributorUpdated,
    }, `Successfully restocked ${updatedProducts.length} products into inventory!${distNote}`);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products/:id/restock
 * Quick single-product stock increment (+cartons or +units) with optional batch & expiry.
 */
async function quickRestockProduct(req, res, next) {
  try {
    const { quantity, batchNumber, expiryDate } = req.body;
    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      return sendError(res, 'quantity must be a positive number', 400);
    }

    const Product = require('./product.model');
    const product = await Product.findOne({ _id: req.params.id, userId: req.user.id });

    if (!product) {
      return sendError(res, 'Product not found', 404);
    }

    productService.addStockBatch(product, {
      quantity: qty,
      batchNumber,
      expiryDate: expiryDate || null,
    });
    await product.save();

    return sendSuccess(res, { product }, `Restocked ${qty} units of ${product.name}`);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProducts,
  getTopSellers,
  getDeadStock,
  getExpiryAlerts,
  assignOpeningBatch,
  discardBatch,
  createProduct,
  updateProduct,
  deleteProduct,
  scanInvoiceOCR,
  confirmRestock,
  quickRestockProduct,
};
