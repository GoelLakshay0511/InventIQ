const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema(
  {
    batchNumber: {
      type: String,
      trim: true,
      default: 'BATCH-DEFAULT',
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Batch quantity cannot be negative'],
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    costPrice: {
      type: Number,
      min: 0,
    },
    invoiceNumber: {
      type: String,
      trim: true,
    },
    supplierName: {
      type: String,
      trim: true,
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    // e.g. "kg", "litre", "unit", "dozen"
    unit: {
      type: String,
      default: 'unit',
      trim: true,
    },
    // Number of units per carton/pack
    packSize: {
      type: Number,
      default: 1,
      min: [1, 'Pack size must be at least 1'],
    },
    currentStock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    // Batch-wise stock tracking for FEFO (First Expired, First Out) & expiry alerts
    batches: {
      type: [batchSchema],
      default: [],
    },
    // Computed or manually set; used to trigger reorder alerts
    reorderPoint: {
      type: Number,
      default: 0,
    },
    distributorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Distributor',
    },
    costPrice: {
      type: Number,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      min: 0,
    },
    // Flagged by the forecasting engine or manually
    isTopSeller: {
      type: Boolean,
      default: false,
    },
    // Soft-delete flag
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Compound index: most queries filter by userId + isActive
productSchema.index({ userId: 1, isActive: 1 });

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
