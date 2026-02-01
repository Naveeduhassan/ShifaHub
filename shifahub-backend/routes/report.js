import { Router } from 'express';
import { getInventoryReport, getDailySalesReport, getProfitLossReport, getExpiryLossReport, getTopSellingProducts, getAdvancedSalesReport } from '../controllers/reportController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = Router();

router.use(auth, tenant, maintenanceCheck);

// Generate Inventory Report
// POST because we might send complex filters
router.post('/inventory', checkPermission(['view_reports', 'manage_medicines']), getInventoryReport);

// Dashboard & Analytics Reports
router.get('/daily-sales', checkPermission(['view_reports', 'view_dashboard']), getDailySalesReport);
router.get('/profit-loss', checkPermission(['view_reports', 'view_financial_reports']), getProfitLossReport);
router.get('/expiry-loss', checkPermission(['view_reports', 'view_financial_reports']), getExpiryLossReport);
router.get('/top-selling', checkPermission(['view_reports', 'view_dashboard']), getTopSellingProducts);
router.get('/advanced-sales', checkPermission(['view_reports', 'view_financial_reports']), getAdvancedSalesReport);

export default router;
