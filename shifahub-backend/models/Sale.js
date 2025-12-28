// models/Sale.js
import mongoose from 'mongoose';

const SaleItemSchema = new mongoose.Schema({
  medicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true,
  },
  name: { type: String, required: true },
  batchNumber: { type: String, required: true },
  salePrice: { type: Number, required: true },
  quantity: { type: Number, required: true },
  total: { type: Number, required: true },
});

const SaleSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  customerName: { type: String, default: 'Guest' },
  customerPhone: String,
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
  },
  items: [SaleItemSchema],
  subtotal: { type: Number, required: true },
  total: { type: Number, required: true },
  paidAmount: { type: Number, required: true },
  changeDue: { type: Number, default: 0 },
  discount: { type: Number, default: 0 }, // Added discount field
  paymentStatus: { type: String, enum: ['Paid', 'Pending', 'Refunded'], default: 'Paid' }, // Added paymentStatus field
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'mobile'],
    default: 'cash',
  },
  invoiceNumber: { type: String }, // ✅ No unique constraint
  isSynced: { type: Boolean, default: true },
  offlineId: { type: String },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: { type: Date, default: Date.now },
});

// ✅ Critical: NO unique index on invoiceNumber
SaleSchema.index({ storeId: 1, createdAt: -1 });
SaleSchema.index({ offlineId: 1 }, { sparse: true });
SaleSchema.index({ invoiceNumber: 1 }, { unique: true, sparse: true });

export default mongoose.model('Sale', SaleSchema);