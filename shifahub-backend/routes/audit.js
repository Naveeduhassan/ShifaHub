import express from 'express';
import checkPermission from '../middleware/checkPermission.js';
import { getAuditLogs } from '../controllers/auditController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.use(auth);

// Only owners or staff with 'view_reports' can see logs
router.get('/', checkPermission(['view_reports', 'manage_staff']), getAuditLogs);

export default router;
