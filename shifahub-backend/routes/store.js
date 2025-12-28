// routes/store.js
import { Router } from 'express';
import {
    getStoreStats,
    updateStoreSettings,
    getMyStore
} from '../controllers/storeController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';
import tenant from '../middleware/tenant.js';

const router = Router();

// All routes protected + tenant-isolated
router.use(auth, tenant);

// Owner/Staff can view stats; Only Owner can update settings
router.get('/stats', roleCheck('owner', 'staff'), getStoreStats);
router.get('/me', roleCheck('owner', 'staff'), getMyStore);
router.put('/settings', roleCheck('owner'), updateStoreSettings);

export default router;
