import express from 'express';
import { createSale, getSales, getSaleById, generateInvoicePDF, getDailySalesReport, syncOfflineSales, returnSale, deleteSale, cancelSale, getTodayStats } from '../controllers/saleController.js';
import { protect } from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = express.Router();

router.use(protect, tenant, maintenanceCheck);

router.route('/')
  .post(checkPermission('manage_sales'), createSale)
  .get(checkPermission(['manage_sales', 'view_reports', 'view_dashboard']), getSales);

router.post('/sync', checkPermission('manage_sales'), syncOfflineSales);
router.get('/daily', checkPermission('view_reports'), getDailySalesReport);
router.get('/stats/today', checkPermission(['manage_sales', 'view_dashboard']), getTodayStats);

router.route('/:id')
  .get(checkPermission('manage_sales'), getSaleById)
  .delete(checkPermission('delete_records'), deleteSale);


router.post('/:id/cancel', checkPermission('void_sales'), cancelSale);

router.post('/:id/return', checkPermission('manage_returns'), returnSale);

router.get('/:id/pdf', checkPermission('manage_sales'), generateInvoicePDF);

export default router;