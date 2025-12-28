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
    validateMedicine
} from '../controllers/medicineController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';
import tenant from '../middleware/tenant.js';

const router = Router();

router.use(auth, tenant);

// Medicine Routes
router.post('/medicines', validateMedicine, roleCheck('owner', 'staff'), addMedicine);
router.get('/medicines', roleCheck('owner', 'staff'), getMedicines);
router.get('/search', roleCheck('owner', 'staff'), searchMedicines);
router.get('/medicines/expiring', roleCheck('owner', 'staff'), getExpiringMedicines);
router.get('/medicines/:id', roleCheck('owner', 'staff'), getMedicineById);
router.put('/medicines/:id', roleCheck('owner', 'staff'), updateMedicine);
router.delete('/medicines/:id', roleCheck('owner'), deleteMedicine);

export default router;