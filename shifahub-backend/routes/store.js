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
import { body } from 'express-validator';

const router = Router();

const validateStoreSettings = [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('phone').optional().trim().isLength({ min: 10, max: 20 }),
    body('alertDays').optional().isInt({ min: 1, max: 365 }),
    body('language').optional().isIn(['en', 'ur']),
    body('currency').optional().isString().isLength({ min: 1, max: 10 }),
    body('brandingColors.primary').optional().isHexColor(),
    body('brandingColors.secondary').optional().isHexColor(),
    body('notificationSettings.emailAlerts').optional().isBoolean(),
    body('backupSettings.autoBackup').optional().isBoolean(),
];


// All routes protected + tenant-isolated + maintenance-aware
router.use(auth, tenant, maintenanceCheck);

// Owner/Staff can view stats; Only Owner can update settings
router.get('/stats', checkPermission(['view_dashboard', 'view_reports']), getStoreStats);
router.get('/me', getMyStore); // Just auth is enough to get own store info
router.put('/settings', checkPermission('owner'), validateStoreSettings, updateStoreSettings);


// Custom Feature Requests
router.post('/custom-requests', checkPermission('owner'), createCustomRequest);
router.get('/custom-requests', checkPermission('owner'), getMyCustomRequests);
router.post('/daily-summary', checkPermission('owner'), triggerDailySummary);

export default router;
