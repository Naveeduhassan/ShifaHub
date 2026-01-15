import express from 'express';
import { getExpenses, addExpense, deleteExpense } from '../controllers/expenseController.js';
import { protect } from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';

const router = express.Router();

router.route('/')
    .get(protect, checkPermission(['view_financial_reports', 'view_reports', 'view_dashboard']), getExpenses)
    .post(protect, checkPermission('manage_expenses'), addExpense);

router.route('/:id')
    .delete(protect, checkPermission('manage_expenses'), deleteExpense);


export default router;
