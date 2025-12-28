// routes/supplier.js
import { Router } from 'express';
import {
    addSupplier,
    getSuppliers,
    getSupplierById,
    updateSupplier,
    deleteSupplier,
    searchSuppliers,
    getSupplierHistory,
    validateSupplier,
} from '../controllers/supplierController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';
import tenant from '../middleware/tenant.js';

const router = Router();

// All routes protected + tenant-isolated
router.use(auth, tenant);

// Staff can view/add/update; only Owner can delete
router.post('/', roleCheck('owner', 'staff'), validateSupplier, addSupplier);
router.get('/', roleCheck('owner', 'staff'), getSuppliers);
router.get('/search', roleCheck('owner', 'staff'), searchSuppliers);
router.get('/:id', roleCheck('owner', 'staff'), getSupplierById);
router.get('/:id/history', roleCheck('owner', 'staff'), getSupplierHistory);
router.put('/:id', roleCheck('owner', 'staff'), validateSupplier, updateSupplier);
router.delete('/:id', roleCheck('owner'), deleteSupplier);

export default router;