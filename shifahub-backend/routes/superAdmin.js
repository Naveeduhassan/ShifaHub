// routes/superAdmin.js
import express from 'express';
const router = express.Router();
import {
    getAllStores, getStoreById, updateStore,
    getAllUsers, getUserById, updateUser,
    getSystemStats, getRecentActivity, setStoreBlocked, approveStore,
    getAllPayments,
    getAllGlobalCompanies, getAllGlobalMedicines,
    getAdminTeam,
    getPendingPaymentsCount,
    getAllPlans,
    getMarketplaceAddons,
    getHealthCheck,
    getSystemSettings,
    updateSystemSettings,
    triggerBackup,
    getCustomRequests,
    updateCustomRequest,
    getAuditLogs
} from '../controllers/superController.js';
import {
    submitContactForm, getAllMessages, replyToMessage, deleteMessage
} from '../controllers/contactController.js';
import { verifyManualPayment, deletePayment, bulkDeletePayments } from '../controllers/subscriptionController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';

// Store Routes
router.get('/stores', auth, roleCheck('superAdmin'), getAllStores);
router.get('/stores/:id', auth, roleCheck('superAdmin'), getStoreById);
router.put('/stores/:id', auth, roleCheck('superAdmin'), updateStore);
router.patch('/stores/:id/block', auth, roleCheck('superAdmin'), setStoreBlocked);
router.patch('/stores/:id/approve', auth, roleCheck('superAdmin'), approveStore);

// User Routes
router.get('/users', auth, roleCheck('superAdmin'), getAllUsers);
router.get('/users/:id', auth, roleCheck('superAdmin'), getUserById);
router.put('/users/:id', auth, roleCheck('superAdmin'), updateUser);

// Stats Route
router.get('/stats', auth, roleCheck('superAdmin'), getSystemStats);
router.get('/recent-activity', auth, roleCheck('superAdmin'), getRecentActivity);

// Help & Contact Management
router.post('/contact', submitContactForm); // Public submission
router.get('/contacts', auth, roleCheck('superAdmin'), getAllMessages);
router.put('/contacts/:id/reply', auth, roleCheck('superAdmin'), replyToMessage);
router.delete('/contacts/:id', auth, roleCheck('superAdmin'), deleteMessage);

// Payment Management
router.get('/payments', auth, roleCheck('superAdmin'), getAllPayments);
router.get('/payments/pending-count', auth, roleCheck('superAdmin'), getPendingPaymentsCount);
router.patch('/payments/:paymentId/approve', auth, roleCheck('superAdmin'), verifyManualPayment);
router.delete('/payments/:id', auth, roleCheck('superAdmin'), deletePayment);
router.post('/payments/bulk-delete', auth, roleCheck('superAdmin'), bulkDeletePayments);

// Internal Admin Team
router.get('/team', auth, roleCheck('superAdmin'), getAdminTeam);

// Plan Management
router.get('/plans', auth, roleCheck('superAdmin'), getAllPlans);

// Marketplace Add-on Management
router.get('/marketplace/addons', auth, roleCheck('superAdmin'), getMarketplaceAddons);

// Global Catalog Management
router.get('/catalog/companies', getAllGlobalCompanies); // Public access for store owners to import
router.get('/catalog/medicines', getAllGlobalMedicines);

// System Maintenance & Health
router.get('/health-check', auth, roleCheck('superAdmin'), getHealthCheck);
router.get('/settings', auth, roleCheck('superAdmin'), getSystemSettings);
router.put('/settings', auth, roleCheck('superAdmin'), updateSystemSettings);
router.post('/backup-trigger', auth, roleCheck('superAdmin'), triggerBackup);

// Custom Feature Requests
router.get('/custom-requests', auth, roleCheck('superAdmin'), getCustomRequests);
router.patch('/custom-requests/:id', auth, roleCheck('superAdmin'), updateCustomRequest);

// Audit Logs
router.get('/audit', auth, roleCheck('superAdmin'), getAuditLogs);

export default router;
