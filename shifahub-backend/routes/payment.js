// routes/payment.js
import { Router } from 'express';
import {
    initiatePayment,
    jazzcashWebhook,
    easypaisaWebhook,
    getPaymentStatus
} from '../controllers/paymentController.js';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';

const router = Router();

// Initiate payment (Store Owner)
router.post('/initiate', auth, tenant, initiatePayment);

// Get payment status (Store Owner)
router.get('/:paymentId/status', auth, tenant, getPaymentStatus);

// Webhook endpoints (No auth - called by payment gateways)
router.post('/webhook/jazzcash', jazzcashWebhook);
router.post('/webhook/easypaisa', easypaisaWebhook);

export default router;
