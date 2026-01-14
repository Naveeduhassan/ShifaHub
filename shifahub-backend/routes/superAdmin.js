// routes/superAdmin.js
import express from 'express';
const router = express.Router();
import {
    createStore, getAllStores, getStoreById, updateStore, deleteStore,
    createUser, getAllUsers, getUserById, updateUser, deleteUser,
    getSystemStats, getRecentActivity, setStoreBlocked,
    createGlobalCompany, getAllGlobalCompanies, createGlobalMedicine, getGlobalMedicinesByCompany, getAllGlobalMedicines
} from '../controllers/superController.js';
import {
    submitContactForm, getAllMessages, replyToMessage, deleteMessage
} from '../controllers/contactController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';

// Store Routes
router.post('/stores', auth, roleCheck('superAdmin'), createStore);
router.get('/stores', auth, roleCheck('superAdmin'), getAllStores);
router.get('/stores/:id', auth, roleCheck('superAdmin'), getStoreById);
router.put('/stores/:id', auth, roleCheck('superAdmin'), updateStore);
router.delete('/stores/:id', auth, roleCheck('superAdmin'), deleteStore);
router.patch('/stores/:id/block', auth, roleCheck('superAdmin'), setStoreBlocked);

// User Routes
router.post('/users', auth, roleCheck('superAdmin'), createUser);
router.get('/users', auth, roleCheck('superAdmin'), getAllUsers);
router.get('/users/:id', auth, roleCheck('superAdmin'), getUserById);
router.put('/users/:id', auth, roleCheck('superAdmin'), updateUser);
router.delete('/users/:id', auth, roleCheck('superAdmin'), deleteUser);

// Stats Route
router.get('/stats', auth, roleCheck('superAdmin'), getSystemStats);
router.get('/recent-activity', auth, roleCheck('superAdmin'), getRecentActivity);

// Help & Contact Management
router.post('/contact', submitContactForm); // Public submission
router.get('/contacts', auth, roleCheck('superAdmin'), getAllMessages);
router.put('/contacts/:id/reply', auth, roleCheck('superAdmin'), replyToMessage);
router.delete('/contacts/:id', auth, roleCheck('superAdmin'), deleteMessage);

// Global Catalog Management
router.post('/catalog/companies', auth, roleCheck('superAdmin'), createGlobalCompany);
router.get('/catalog/companies', getAllGlobalCompanies); // Public access for store owners to import
router.post('/catalog/medicines', auth, roleCheck('superAdmin'), createGlobalMedicine);
router.get('/catalog/medicines', getAllGlobalMedicines);
router.get('/catalog/companies/:companyId/medicines', getGlobalMedicinesByCompany);

export default router;
