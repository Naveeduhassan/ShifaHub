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
  purchasePrice: { type: Number }, // Track COGS
  quantity: { type: Number, required: true },
  taxRate: { type: Number, default: 0 }, // Store aggregate percentage (GST + Advance + Sale)
  taxAmount: { type: Number, default: 0 }, // Store aggregate fixed amount
  gstRate: { type: Number, default: 0 },
  advanceTaxRate: { type: Number, default: 0 },
  saleTaxRate: { type: Number, default: 0 },
  gstAmount: { type: Number, default: 0 },
  advanceTaxAmount: { type: Number, default: 0 },
  saleTaxAmount: { type: Number, default: 0 },
  total: { type: Number, required: true },
});

const SaleSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  customerName: { type: String, default: 'Guest' },
  customerEmail: String,
  customerPhone: String,
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
  },
  items: [SaleItemSchema],
  subtotal: { type: Number, required: true },
  discountAmount: { type: Number, default: 0 }, // Fixed discount amount
  discountPercentage: { type: Number, default: 0 }, // New discount percentage field
  taxAmount: { type: Number, default: 0 }, // Aggregate Tax
  gstAmount: { type: Number, default: 0 },
  advanceTaxAmount: { type: Number, default: 0 },
  saleTaxAmount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  paidAmount: { type: Number, required: true },
  changeDue: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['Paid', 'Partially Paid', 'Unpaid', 'Refunded', 'Partially Returned', 'Credit', 'Cancelled'], default: 'Paid' },
  paymentMethod: { type: String, enum: ['cash', 'card', 'online'], default: 'cash' },
  paymentReference: { type: String }, // New: Cheque/Transaction ID

  // Professional Details
  doctorName: { type: String }, // New
  patientDetails: {
    age: { type: Number },
    gender: { type: String, enum: ['Male', 'Female', 'Other'] }
  },
  notes: { type: String }, // New: Accounting notes

  // Returns Management
  returns: [{
    date: { type: Date, default: Date.now },
    reason: String,
    totalAmount: Number,
    returnedByEmployeeId: String, // Store Staff ID who processed the return
    items: [{
      medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine' },
      batchNumber: String,
      quantity: Number,
      amount: Number,
      taxRecovered: Number
    }],
    returnVerifiedBy: String,
    staffRoleSnapshot: String,
    returnId: { type: mongoose.Schema.Types.ObjectId, ref: 'Return' }
  }],
  refundedAmount: { type: Number, default: 0 },
  invoiceNumber: { type: String }, // ✅ No unique constraint
  isSynced: { type: Boolean, default: true },
  offlineId: { type: String },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  salesmanEmployeeId: { type: String }, // Snapshot of Staff ID (e.g. S-001)
  salesmanName: { type: String }, // Snapshot of Staff Name
  createdAt: { type: Date, default: Date.now },
});

// ✅ Critical: NO unique index on invoiceNumber
SaleSchema.index({ storeId: 1, createdAt: -1 });
SaleSchema.index({ offlineId: 1 }, { sparse: true });
SaleSchema.index({ invoiceNumber: 1 }, { unique: true, sparse: true });

export default mongoose.model('Sale', SaleSchema);