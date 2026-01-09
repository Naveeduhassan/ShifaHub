import mongoose from 'mongoose';
import Expense from '../models/Expense.js';

// Get Expenses
export const getExpenses = async (req, res) => {
    try {
        const { page = 1, limit = 20, startDate, endDate, category } = req.query;
        const storeId = req.user.storeId;
        const query = { storeId };

        if (startDate && endDate) {
            query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
        }
        if (category) {
            query.category = category;
        }

        const expenses = await Expense.find(query)
            .sort({ date: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit));

        const total = await Expense.countDocuments(query);

        // Calculate total stats for the filter
        const stats = await Expense.aggregate([
            {
                $match: {
                    ...query,
                    storeId: new mongoose.Types.ObjectId(storeId)
                }
            },
            { $group: { _id: null, totalAmount: { $sum: '$amount' } } }
        ]);

        res.json({
            expenses,
            totalAmount: stats[0]?.totalAmount || 0,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// Add Expense
export const addExpense = async (req, res) => {
    try {
        const { title, amount, category, date, notes } = req.body;
        const { storeId, id: userId } = req.user;

        const expense = new Expense({
            storeId,
            title,
            amount,
            category,
            date: date || new Date(),
            notes,
            createdBy: userId
        });

        await expense.save();
        res.status(201).json(expense);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// Delete Expense
export const deleteExpense = async (req, res) => {
    try {
        const expense = await Expense.findById(req.params.id);
        if (!expense) return res.status(404).json({ msg: 'Expense not found' });

        if (expense.storeId.toString() !== req.user.storeId) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        await expense.deleteOne();
        res.json({ msg: 'Expense removed' });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
