// models/Shift.js
import mongoose from 'mongoose';

const ShiftSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },
    staffId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    startTime: {
        type: Date,
        default: Date.now,
    },
    endTime: {
        type: Date,
    },
    openingCash: {
        type: Number,
        default: 0,
    },
    expectedCash: {
        type: Number, // Calculated: Opening + Cash Sales - Cash Returns - Cash Expenses
        default: 0,
    },
    actualCash: {
        type: Number,
        default: 0,
    },
    discrepancy: {
        type: Number,
        default: 0,
    },
    notes: String,
    status: {
        type: String,
        enum: ['Open', 'Closed'],
        default: 'Open',
    },
    summary: {
        cashSales: { type: Number, default: 0 },
        cardSales: { type: Number, default: 0 },
        onlineSales: { type: Number, default: 0 },
        returns: { type: Number, default: 0 },
        expenses: { type: Number, default: 0 },
        totalSales: { type: Number, default: 0 },
    }
}, { timestamps: true });

ShiftSchema.index({ storeId: 1, staffId: 1, status: 1 });
ShiftSchema.index({ storeId: 1, startTime: -1 });

export default mongoose.model('Shift', ShiftSchema);
