// routes/report.js
import { Router } from 'express';
import { getInventoryReport, getDailySalesReport, getProfitLossReport, getExpiryLossReport, getTopSellingProducts } from '../controllers/reportController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';
import tenant from '../middleware/tenant.js';

const router = Router();

router.use(auth, tenant);

// Generate Inventory Report
// POST because we might send complex filters
router.post('/inventory', roleCheck('owner', 'superadmin', 'manager'), getInventoryReport);

// Dashboard & Analytics Reports
router.get('/daily-sales', roleCheck('owner', 'superadmin', 'manager'), getDailySalesReport);
router.get('/profit-loss', roleCheck('owner', 'superadmin', 'manager'), getProfitLossReport);
router.get('/expiry-loss', roleCheck('owner', 'superadmin', 'manager'), getExpiryLossReport);
router.get('/top-selling', roleCheck('owner', 'superadmin', 'manager'), getTopSellingProducts);

export default router;
