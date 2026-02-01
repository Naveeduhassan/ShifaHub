import express from 'express';
import { listBackups, restoreBackup, createManualBackup, downloadBackup } from '../controllers/backupController.js';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';
import checkPermission from '../middleware/checkPermission.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = express.Router();

router.use(auth, tenant, maintenanceCheck);

// Super Admin: Full access | Store Owner: Full access | Staff: With specific permissions
router.get('/', checkPermission(['manage_staff', 'delete_records']), listBackups);
router.post('/create', checkPermission(['manage_staff', 'delete_records']), createManualBackup); // ✅ Manual Backup Route
router.get('/download/:fileName', checkPermission(['manage_staff', 'delete_records']), downloadBackup); // ✅ Download Route
router.post('/restore', checkPermission(['manage_staff', 'delete_records']), restoreBackup); // ✅ Restore Route

export default router;
