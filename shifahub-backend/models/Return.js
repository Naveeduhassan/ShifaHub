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

    items: [ReturnItemSchema],

    totalRefundAmount: { type: Number, required: true },
    refundMethod: {
        type: String,
        enum: ['Cash', 'Credit', 'Card'],
        default: 'Cash'
    },
    actionTaken: {
        type: String,
        enum: ['Refunded', 'Credit Note', 'Exchange'],
        default: 'Refunded'
    }, // Added
    reason: {
        type: String,
        enum: ['Expired', 'Wrong Item', 'Side Effect', 'Customer Request', 'Other'],
        required: true
    },

    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Return', ReturnSchema);
