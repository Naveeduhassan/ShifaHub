// routes/medicine.routes.js
import { Router } from 'express';
import {
    addMedicine,
    getMedicines,
    getMedicineById,
    updateMedicine,
    deleteMedicine,
    searchMedicines,
    getExpiringMedicines,
    validateMedicine,
    addBatch,
    importGlobalCatalog,
    importCompanyMedicines
} from '../controllers/medicineController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = Router();

router.use(auth, tenant, maintenanceCheck);

// Medicine Routes
router.post('/', validateMedicine, checkPermission('manage_medicines'), addMedicine);
router.post('/batch', checkPermission('manage_medicines'), addBatch); // New Batch Route
router.post('/catalog/import', checkPermission('manage_medicines'), importGlobalCatalog);
router.post('/catalog/import-company', checkPermission('manage_medicines'), importCompanyMedicines);
router.get('/', checkPermission(['manage_medicines', 'manage_sales']), getMedicines); // Or just auth for reading? Assuming manage access needed.
router.get('/search', checkPermission(['manage_medicines', 'manage_sales']), searchMedicines);
router.get('/expiring', checkPermission(['manage_medicines', 'manage_sales', 'view_reports']), getExpiringMedicines);
router.get('/:id', checkPermission(['manage_medicines', 'manage_sales']), getMedicineById);
router.put('/:id', checkPermission('manage_medicines'), updateMedicine);
router.delete('/:id', checkPermission('delete_records'), deleteMedicine);

export default router;