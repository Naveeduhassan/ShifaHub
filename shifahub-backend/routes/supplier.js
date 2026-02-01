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
    addStockFromSupplier,
    returnStockToSupplier,
    getAutoReorderSuggestions
} from '../controllers/supplierController.js';

import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = Router();

// All routes protected + tenant-isolated + maintenance-aware
router.use(auth, tenant, maintenanceCheck);

// Use permissions instead of roleCheck
router.post('/', checkPermission('manage_suppliers'), validateSupplier, addSupplier);
router.get('/', checkPermission('manage_suppliers'), getSuppliers);
router.get('/search', checkPermission('manage_suppliers'), searchSuppliers);
router.get('/suggestions', checkPermission('manage_suppliers'), getAutoReorderSuggestions); // New Route
router.get('/:id', checkPermission('manage_suppliers'), getSupplierById);
router.get('/:id/history', checkPermission('manage_suppliers'), getSupplierHistory);
router.post('/:id/add-stock', checkPermission('manage_suppliers'), addStockFromSupplier);
router.post('/:id/return-stock', checkPermission('manage_suppliers'), returnStockToSupplier); // New Route
router.put('/:id', checkPermission('manage_suppliers'), validateSupplier, updateSupplier);
router.delete('/:id', checkPermission('delete_records'), deleteSupplier);

export default router;