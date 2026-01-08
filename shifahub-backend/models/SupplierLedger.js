// models/SupplierLedger.js
import mongoose from 'mongoose';

const SupplierLedgerSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },
    supplierId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Supplier',
        required: true,
    },
    purchaseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Purchase',
    },
    type: {
        type: String,
        enum: ['Purchase', 'Payment', 'Return', 'Adjustment'],
        required: true,
    },
    description: String,
    totalAmount: {
        type: Number,
        default: 0,
    },
    paidAmount: {
        type: Number,
        default: 0,
    },
    balance: {
        type: Number,
        required: true,
    },
    runningBalance: {
        type: Number,
    },
    paidTo: String,
    paymentMethod: String,
    date: {
        type: Date,
        default: Date.now,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
}, { timestamps: true });

SupplierLedgerSchema.index({ storeId: 1, supplierId: 1 });
SupplierLedgerSchema.index({ storeId: 1, date: -1 });

export default mongoose.model('SupplierLedger', SupplierLedgerSchema);
