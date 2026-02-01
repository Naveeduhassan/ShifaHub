// routes/superAdmin.js
import express from 'express';
const router = express.Router();
import {
    createStore, getAllStores, getStoreById, updateStore, deleteStore,
    createUser, getAllUsers, getUserById, updateUser, deleteUser,
    getSystemStats, getRecentActivity, setStoreBlocked, approveStore,
    getAllPayments, approvePayment, updateStoreFeatures,
    getGlobalSettings, updateGlobalSettings,
    createGlobalCompany, getAllGlobalCompanies, createGlobalMedicine, getGlobalMedicinesByCompany, getAllGlobalMedicines,
    getAdminTeam, createAdminStaff,
    getCustomRequests, updateCustomRequest,
    createPlan, getAllPlans, updatePlan, deletePlan,
    createAnnouncement, getAllAnnouncements, deleteAnnouncement,
    updatePolicy, getPolicyByType,
    getGlobalAuditLogs,
    getMarketplaceAddons, createMarketplaceAddon, updateMarketplaceAddon, deleteMarketplaceAddon,
    runSystemCheck, triggerGlobalBackup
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
router.patch('/stores/:id/approve', auth, roleCheck('superAdmin'), approveStore);
router.patch('/stores/:id/features', auth, roleCheck('superAdmin'), updateStoreFeatures);

// User Routes
router.post('/users', auth, roleCheck('superAdmin'), createUser);
router.get('/users', auth, roleCheck('superAdmin'), getAllUsers);
router.get('/users/:id', auth, roleCheck('superAdmin'), getUserById);
router.put('/users/:id', auth, roleCheck('superAdmin'), updateUser);
router.delete('/users/:id', auth, roleCheck('superAdmin'), deleteUser);

// Stats Route
router.get('/stats', auth, roleCheck('superAdmin'), getSystemStats);
router.get('/recent-activity', auth, roleCheck('superAdmin'), getRecentActivity);

// System Settings
router.get('/settings', auth, roleCheck('superAdmin'), getGlobalSettings);
router.put('/settings', auth, roleCheck('superAdmin'), updateGlobalSettings);
router.get('/health-check', auth, roleCheck('superAdmin'), runSystemCheck);
router.post('/backup-trigger', auth, roleCheck('superAdmin'), triggerGlobalBackup);

// Help & Contact Management
router.post('/contact', submitContactForm); // Public submission
router.get('/contacts', auth, roleCheck('superAdmin'), getAllMessages);
router.put('/contacts/:id/reply', auth, roleCheck('superAdmin'), replyToMessage);
router.delete('/contacts/:id', auth, roleCheck('superAdmin'), deleteMessage);

// Payment Management
router.get('/payments', auth, roleCheck('superAdmin'), getAllPayments);
router.patch('/payments/:id/approve', auth, roleCheck('superAdmin'), approvePayment);

// Custom Feature Requests (Marketplace)
router.get('/custom-requests', auth, roleCheck('superAdmin'), getCustomRequests);
router.patch('/custom-requests/:id', auth, roleCheck('superAdmin'), updateCustomRequest);

// Internal Admin Team
router.get('/team', auth, roleCheck('superAdmin'), getAdminTeam);
router.post('/team', auth, roleCheck('superAdmin'), createAdminStaff);

// Plan Management
router.post('/plans', auth, roleCheck('superAdmin'), createPlan);
router.get('/plans', auth, roleCheck('superAdmin'), getAllPlans);
router.put('/plans/:id', auth, roleCheck('superAdmin'), updatePlan);
router.delete('/plans/:id', auth, roleCheck('superAdmin'), deletePlan);

// Announcement Management
router.post('/announcements', auth, roleCheck('superAdmin'), createAnnouncement);
router.get('/announcements', auth, roleCheck('superAdmin'), getAllAnnouncements);
router.delete('/announcements/:id', auth, roleCheck('superAdmin'), deleteAnnouncement);

// Legal/Policy Management
router.put('/legal', auth, roleCheck('superAdmin'), updatePolicy);
router.get('/legal/:type', getPolicyByType);

// Security Audit
router.get('/audit', auth, roleCheck('superAdmin'), getGlobalAuditLogs);

// Marketplace Add-on Management
router.get('/marketplace/addons', auth, roleCheck('superAdmin'), getMarketplaceAddons);
router.post('/marketplace/addons', auth, roleCheck('superAdmin'), createMarketplaceAddon);
router.put('/marketplace/addons/:id', auth, roleCheck('superAdmin'), updateMarketplaceAddon);
router.delete('/marketplace/addons/:id', auth, roleCheck('superAdmin'), deleteMarketplaceAddon);

// Global Catalog Management
router.post('/catalog/companies', auth, roleCheck('superAdmin'), createGlobalCompany);
router.get('/catalog/companies', getAllGlobalCompanies); // Public access for store owners to import
router.post('/catalog/medicines', auth, roleCheck('superAdmin'), createGlobalMedicine);
router.get('/catalog/medicines', getAllGlobalMedicines);
router.get('/catalog/companies/:companyId/medicines', getGlobalMedicinesByCompany);

export default router;
