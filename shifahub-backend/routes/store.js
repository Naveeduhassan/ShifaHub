// routes/store.js
import { Router } from 'express';
import {
    getStoreStats,
    updateStoreSettings,
    getMyStore
} from '../controllers/storeController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';

const router = Router();

// All routes protected + tenant-isolated
router.use(auth, tenant);

// Owner/Staff can view stats; Only Owner can update settings
router.get('/stats', checkPermission(['view_dashboard', 'view_reports']), getStoreStats);
router.get('/me', getMyStore); // Just auth is enough to get own store info
router.put('/settings', checkPermission('owner'), updateStoreSettings);


export default router;
