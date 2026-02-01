import { Router } from 'express';
import {
    getStaff,
    addStaff,
    updateStaff,
    deleteStaff,
    resetStaffPassword,
    validateStaff
} from '../controllers/staffController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = Router();

// All routes require auth + tenant + maintenance_awareness + manage_staff permission
router.use(auth, tenant, maintenanceCheck, checkPermission('manage_staff'));

router.get('/', getStaff);
router.post('/', validateStaff, addStaff);
router.put('/:id', updateStaff);
router.delete('/:id', checkPermission('delete_records'), deleteStaff);
router.post('/:id/reset-password', resetStaffPassword);

export default router;
