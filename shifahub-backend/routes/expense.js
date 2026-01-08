import express from 'express';
import { getExpenses, addExpense, deleteExpense } from '../controllers/expenseController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.route('/')
    .get(protect, authorize('owner', 'manager'), getExpenses)
    .post(protect, authorize('owner', 'manager'), addExpense);

router.route('/:id')
    .delete(protect, authorize('owner'), deleteExpense);

export default router;
