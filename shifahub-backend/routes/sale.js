// routes/sale.js
import { Router } from 'express';
import { 
  createSale, 
  getSales, 
  getSaleById, 
  generateInvoicePDF, 
  getDailySalesReport,
  syncOfflineSales 
} from '../controllers/saleController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';
import tenant from '../middleware/tenant.js';

const router = Router();

router.use(auth, tenant);

// Sales Routes
router.post('/', roleCheck('owner', 'staff'), createSale);
router.post('/sync', roleCheck('owner', 'staff'), syncOfflineSales);
router.get('/', roleCheck('owner', 'staff'), getSales);
router.get('/:id', roleCheck('owner', 'staff'), getSaleById);
router.get('/:id/invoice', roleCheck('owner', 'staff'), generateInvoicePDF);
router.get('/daily-report', roleCheck('owner', 'staff'), getDailySalesReport);

export default router;