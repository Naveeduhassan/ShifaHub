import express from 'express';
import { listBackups, restoreBackup } from '../controllers/backupController.js';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';
import checkPermission from '../middleware/checkPermission.js';

const router = express.Router();

router.use(auth, tenant);

// Only owners or staff with 'delete_records' can manage backups
router.get('/', checkPermission(['manage_staff', 'delete_records']), listBackups);
router.post('/restore', checkPermission(['delete_records']), restoreBackup);

export default router;
