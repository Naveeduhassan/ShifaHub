// routes/store.js
import { Router } from 'express';
import {
    getStoreStats,
    updateStoreSettings,
    getMyStore,
    createCustomRequest,
    getMyCustomRequests,
    getAvailableAddons,
    triggerDailySummary
} from '../controllers/storeController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = Router();

// All routes protected + tenant-isolated + maintenance-aware
router.use(auth, tenant, maintenanceCheck);

// Owner/Staff can view stats; Only Owner can update settings
router.get('/stats', checkPermission(['view_dashboard', 'view_reports']), getStoreStats);
router.get('/me', getMyStore); // Just auth is enough to get own store info
router.put('/settings', checkPermission('owner'), updateStoreSettings);

// Custom Feature Requests
router.post('/custom-requests', checkPermission('owner'), createCustomRequest);
router.get('/custom-requests', checkPermission('owner'), getMyCustomRequests);
router.post('/daily-summary', checkPermission('owner'), triggerDailySummary);

export default router;
