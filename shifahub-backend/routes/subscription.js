// routes/subscription.js
import { Router } from 'express';
import {
    createPlan,
    getAllPlans,
    updatePlan,
    assignPlanToStore,
    getAllSubscriptions,
    getMySubscription,
    getAvailablePlans,
    requestManualPayment,
    getPaymentHistory,
    verifyManualPayment,
    validatePlan,
    deleteSubscription,
    getAllPayments,
    updateSubscription
} from '../controllers/subscriptionController.js';
import auth from '../middleware/auth.js';
import roleCheck from '../middleware/roleCheck.js';
import tenant from '../middleware/tenant.js';
import upload from '../middleware/upload.js';

const router = Router();

// Super Admin Routes
router.post('/plans', auth, roleCheck('superAdmin'), validatePlan, createPlan);
router.get('/plans/all', auth, roleCheck('superAdmin'), getAllPlans);
router.put('/plans/:id', auth, roleCheck('superAdmin'), updatePlan);
router.post('/assign', auth, roleCheck('superAdmin'), assignPlanToStore);
router.get('/all', auth, roleCheck('superAdmin'), getAllSubscriptions);
router.get('/payments/all', auth, roleCheck('superAdmin'), getAllPayments);
router.patch('/payments/:paymentId/verify', auth, roleCheck('superAdmin'), verifyManualPayment);
router.put('/:id', auth, roleCheck('superAdmin'), updateSubscription);
router.delete('/:id', auth, roleCheck('superAdmin'), deleteSubscription);

// Store Owner Routes
router.get('/my-subscription', auth, tenant, getMySubscription);
router.get('/plans', auth, tenant, getAvailablePlans);
router.post('/payment/manual', auth, tenant, upload.single('screenshot'), requestManualPayment);
router.get('/payments', auth, tenant, getPaymentHistory);

export default router;
