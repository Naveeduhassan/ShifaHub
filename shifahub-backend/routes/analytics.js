// routes/analytics.js
import { Router } from 'express';
import {
    getPlatformOverview,
    getRevenueAnalytics,
    getStoreGrowth,
    getTopStores,
    getSubscriptionAnalytics
} from '../controllers/analyticsController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';

const router = Router();

// All routes require super admin
router.use(auth, roleCheck('superAdmin'));

router.get('/overview', getPlatformOverview);
router.get('/revenue', getRevenueAnalytics);
router.get('/store-growth', getStoreGrowth);
router.get('/top-stores', getTopStores);
router.get('/subscriptions', getSubscriptionAnalytics);

export default router;
