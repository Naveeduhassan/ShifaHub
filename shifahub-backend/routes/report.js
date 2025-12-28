// routes/report.js
import { Router } from 'express';
import {
    getDailySalesReport,
    getMonthlySalesReport,
    getProfitLossReport,
    getExpiryLossReport,
    getTopSellingReport
} from '../controllers/reportController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';
import tenant from '../middleware/tenant.js';

const router = Router();

// All routes require auth + tenant + owner/staff with view_reports permission
router.use(auth, tenant, roleCheck('owner', 'staff'));

router.get('/daily-sales', getDailySalesReport);
router.get('/monthly-sales', getMonthlySalesReport);
router.get('/profit-loss', getProfitLossReport);
router.get('/expiry-loss', getExpiryLossReport);
router.get('/top-selling', getTopSellingReport);

export default router;
