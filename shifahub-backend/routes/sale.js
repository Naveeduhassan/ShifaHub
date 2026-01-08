import express from 'express';
import { createSale, getSales, getSaleById, generateInvoicePDF, getDailySalesReport, syncOfflineSales, returnSale, deleteSale } from '../controllers/saleController.js';
import { protect } from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';

const router = express.Router();

router.use(protect, tenant);

router.route('/')
  .post(checkPermission('manage_sales'), createSale)
  .get(checkPermission('manage_sales'), getSales);

router.post('/sync', checkPermission('manage_sales'), syncOfflineSales);
router.get('/daily', checkPermission('view_reports'), getDailySalesReport);

router.route('/:id')
  .get(checkPermission('manage_sales'), getSaleById)
  .delete(checkPermission('delete_records'), deleteSale);

router.post('/:id/return', checkPermission('manage_sales'), returnSale);

router.get('/:id/invoice', checkPermission('manage_sales'), generateInvoicePDF);

export default router;