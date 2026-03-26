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
import { body } from 'express-validator';

const router = Router();

// All routes require auth + tenant + maintenance_awareness + manage_staff permission
router.use(auth, tenant, maintenanceCheck, checkPermission('manage_staff'));

const validateStaffUpdate = [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('role').optional().isIn(['owner', 'admin', 'manager', 'pharmacist', 'salesperson', 'technician']),
    body('permissions').optional().isArray(),
    body('isActive').optional().isBoolean(),
];

router.get('/', getStaff);
router.post('/', validateStaff, addStaff);
router.put('/:id', validateStaffUpdate, updateStaff);

router.delete('/:id', checkPermission('delete_records'), deleteStaff);
router.post('/:id/reset-password', resetStaffPassword);

export default router;
