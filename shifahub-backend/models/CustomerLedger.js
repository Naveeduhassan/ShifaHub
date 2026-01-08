// models/CustomerLedger.js
import mongoose from 'mongoose';

const CustomerLedgerSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true,
    },
    saleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Sale',
    },
    type: {
        type: String,
        enum: ['Sale', 'Payment', 'Return', 'Adjustment'],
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
        type: Number, // Balance of this specific transaction
        required: true,
    },
    runningBalance: {
        type: Number, // Cumulative balance after this transaction
    },
    receivedBy: String,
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

CustomerLedgerSchema.index({ storeId: 1, customerId: 1 });
CustomerLedgerSchema.index({ storeId: 1, date: -1 });

export default mongoose.model('CustomerLedger', CustomerLedgerSchema);
