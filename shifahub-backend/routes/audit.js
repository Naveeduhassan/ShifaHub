import express from 'express';
import roleCheck from '../middleware/roleCheck.js';
import { getAuditLogs } from '../controllers/auditController.js';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = express.Router();

router.use(auth, tenant, maintenanceCheck);

// SECURITY: Only store owners can view audit logs for accountability and security monitoring
// Staff should NOT have access to audit logs regardless of permissions
router.get('/', roleCheck('owner'), getAuditLogs);

export default router;

