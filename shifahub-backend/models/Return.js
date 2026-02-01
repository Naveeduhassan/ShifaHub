import mongoose from 'mongoose';

const ReturnItemSchema = new mongoose.Schema({
    medicineId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Medicine',
        required: true
    },
    name: { type: String, required: true },
    batchNumber: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    taxRate: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    advanceTaxAmount: { type: Number, default: 0 },
    saleTaxAmount: { type: Number, default: 0 },
    expiryDate: { type: Date }, // Added for Pro Receipt
    condition: {
        type: String,
        enum: ['Resellable', 'Damaged', 'Expired'],
        default: 'Resellable'
    }
});

const ReturnSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },
    originalSaleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Sale',
        required: true
    },
    originalInvoiceNumber: { type: String, required: true },
    customerName: { type: String }, // Added for easier searching

    // Staff IDs for Audit
    returnedByStaffId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    returnedByEmployeeId: { type: String }, // Snapshot

    originalSalesmanId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    billingStaffName: { type: String },
    billingStaffEmployeeId: { type: String },

    items: [ReturnItemSchema],

    totalRefundAmount: { type: Number, required: true },
    totalTaxRefunded: { type: Number, default: 0 },
    totalGstRefunded: { type: Number, default: 0 },
    totalAdvanceTaxRefunded: { type: Number, default: 0 },
    totalSaleTaxRefunded: { type: Number, default: 0 },
    calculatedRefundAmount: { type: Number },
    isManualRefund: { type: Boolean, default: false },
    refundMethod: {
        type: String,
        enum: ['Cash', 'Credit', 'Card'],
        default: 'Cash'
    },
    returnType: {
        type: String,
        enum: ['Cash Return', 'Adjust in Next Purchase', 'Store Credit'],
        default: 'Cash Return'
    },
    returnedByStaffRole: { type: String }, // Snapshot
    actionTaken: {
        type: String,
        enum: ['Refunded', 'Credit Note', 'Exchange'],
        default: 'Refunded'
    }, // Added
    reason: {
        type: String,
        required: true
    },
    // Financial Snapshot for receipts
    originalTotal: { type: Number },
    originalSubtotal: { type: Number }, // Added
    originalDiscount: { type: Number },
    originalDiscountPercentage: { type: Number }, // Added
    originalNotes: { type: String }, // Added
    originalPaidAmount: { type: Number },
    returnedByStaffName: { type: String },

    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Return', ReturnSchema);
