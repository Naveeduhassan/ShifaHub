import express from 'express';
import { getExpenses, addExpense, deleteExpense } from '../controllers/expenseController.js';
import { protect } from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = express.Router();

router.use(protect, maintenanceCheck);

router.route('/')
    .get(checkPermission(['view_financial_reports', 'view_reports', 'view_dashboard']), getExpenses)
    .post(checkPermission('manage_expenses'), addExpense);

router.route('/:id')
    .delete(checkPermission('manage_expenses'), deleteExpense);


export default router;
