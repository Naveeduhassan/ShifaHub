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
    startTrial,
    requestManualPayment,
    getPaymentHistory,
    verifyManualPayment,
    validatePlan,
    deleteSubscription,
    getAllPayments,
    updateSubscription,
    deletePlan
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
router.delete('/plans/:id', auth, roleCheck('superAdmin'), deletePlan);
router.post('/assign', auth, roleCheck('superAdmin'), assignPlanToStore);
router.get('/all', auth, roleCheck('superAdmin'), getAllSubscriptions);
router.get('/payments/all', auth, roleCheck('superAdmin'), getAllPayments);
router.patch('/payments/:paymentId/verify', auth, roleCheck('superAdmin'), verifyManualPayment);
router.delete('/payments/:paymentId', auth, roleCheck('superAdmin'), async (req, res) => {
    // placeholder - forward to controller if implemented
    const { paymentId } = req.params;
    try {
        const Payment = (await import('../models/Payment.js')).default;
        const payment = await Payment.findById(paymentId);
        if (!payment) return res.status(404).json({ msg: 'Payment not found' });
        await Payment.findByIdAndDelete(paymentId);
        return res.json({ msg: 'Payment deleted' });
    } catch (err) {
        console.error('Delete payment error:', err.message);
        return res.status(500).json({ msg: 'Server error' });
    }
});

// Bulk delete payments
router.post('/payments/bulk-delete', auth, roleCheck('superAdmin'), async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ msg: 'Payment ids required' });
    try {
        const Payment = (await import('../models/Payment.js')).default;
        await Payment.deleteMany({ _id: { $in: ids } });
        return res.json({ msg: 'Payments deleted' });
    } catch (err) {
        console.error('Bulk delete payments error:', err.message);
        return res.status(500).json({ msg: 'Server error' });
    }
});
router.put('/:id', auth, roleCheck('superAdmin'), updateSubscription);
router.delete('/:id', auth, roleCheck('superAdmin'), deleteSubscription);

// Public Routes
router.get('/public/plans', getAvailablePlans);

// Store Owner / Onboarding Routes
// Allow owners without a store to view plans and their trial status (auth only)
router.get('/my-subscription', auth, getMySubscription);
router.get('/plans', auth, getAvailablePlans);
// Start a 1-Month free trial and create a store (onboarding)
router.post('/start-trial', auth, startTrial);
router.post('/payment/manual', auth, tenant, upload.single('screenshot'), requestManualPayment);
router.get('/payments', auth, tenant, getPaymentHistory);

export default router;
