import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    category: {
        type: String,
        required: true, // e.g., 'Rent', 'Electricity', 'Salaries', 'Maintenance', 'Other'
        trim: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    notes: {
        type: String,
        trim: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
});

expenseSchema.index({ storeId: 1, date: -1 });

export default mongoose.model('Expense', expenseSchema);
