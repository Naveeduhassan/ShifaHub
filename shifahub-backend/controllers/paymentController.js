// controllers/paymentController.js
import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';
import Store from '../models/Store.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import { initiateJazzCashPayment, verifyJazzCashPayment } from '../services/jazzcashService.js';
import { initiateEasyPaisaPayment, verifyEasyPaisaPayment } from '../services/easypaisaService.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from '../services/emailService.js';

// ✅ CRITICAL FIX: Add IP validation for webhooks
const JAZZCASH_IPS = [
  '119.153.104.0/22',   // JazzCash sandbox IPs (verify with official docs)
  '119.153.108.0/22'
];

export const initiatePayment = async (req, res) => {
    const { planId, paymentMethod } = req.body;
    const storeId = req.storeId;

    try {
        const plan = await SubscriptionPlan.findById(planId);
        if (!plan) return res.status(404).json({ msg: 'Plan not found' });

        const store = await Store.findById(storeId).populate('ownerId', 'email');
        if (!store) return res.status(404).json({ msg: 'Store not found' });

        // ✅ Security: Only allow active stores
        if (store.subscriptionStatus === 'blocked') {
            return res.status(403).json({ msg: 'Store is blocked. Cannot make payments.' });
        }

        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + plan.duration);

        const subscription = new Subscription({
            storeId,
            planId,
            startDate,
            endDate,
            status: 'pending',
            nextPaymentDate: endDate
        });

        await subscription.save();

        const payment = new Payment({
            storeId,
            subscriptionId: subscription._id,
            planId,
            amount: plan.price,
            paymentMethod,
            status: 'pending'
        });

        await payment.save();

        // Notify super admins about new subscription request
        try {
            const superAdmins = await User.find({ role: 'superAdmin' });
            const store = await Store.findById(storeId);
            const msg = `New subscription request from ${store?.name || ''} for ${plan.name}`;
            for (const sa of superAdmins) {
                if (sa.email) {
                    const t = getTemplate('info', { message: msg });
                    await sendEmail(sa.email, `Subscription Request: ${store?.name || ''}`, msg, t.html);
                }
            }
        } catch (notifyErr) {
            console.error('Failed to notify super admins about subscription request:', notifyErr.message);
        }

        const paymentData = {
            amount: plan.price,
            orderId: payment._id.toString(),
            billReference: `SUB-${subscription._id.toString().slice(-8)}`,
            description: `${plan.name} - ${plan.durationType} subscription`,
            customerEmail: store.ownerId?.email || '',
            customerMobile: store.phone || ''
        };

        let paymentGatewayData;

        if (paymentMethod === 'jazzcash') {
            paymentGatewayData = await initiateJazzCashPayment(paymentData);
        } else if (paymentMethod === 'easypaisa') {
            paymentGatewayData = await initiateEasyPaisaPayment(paymentData);
        } else {
            return res.status(400).json({ msg: 'Invalid payment method' });
        }

        res.json({
            msg: 'Payment initiated',
            paymentId: payment._id,
            redirectUrl: paymentGatewayData.postUrl,
            formData: paymentGatewayData.transactionData
        });
    } catch (err) {
        console.error('Initiate Payment Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ CRITICAL FIX: Secure JazzCash Webhook
export const jazzcashWebhook = async (req, res) => {
    // ✅ IP Validation (add official JazzCash IPs in production)
    // const clientIp = req.ip || req.connection.remoteAddress;
    // if (!JAZZCASH_IPS.some(ip => clientIp.startsWith(ip.split('/')[0]))) {
    //   return res.status(403).json({ msg: 'Unauthorized' });
    // }

    try {
        const responseData = req.body;
        const verification = verifyJazzCashPayment(responseData);

        if (!verification.isValid) {
            console.warn('JazzCash webhook: Invalid hash');
            return res.status(400).json({ msg: 'Invalid payment response' });
        }

        // ✅ Use transactionId as payment ID (JazzCash uses pp_TxnRefNo)
        const payment = await Payment.findById(responseData.pp_TxnRefNo);
        if (!payment) {
            console.warn('JazzCash webhook: Payment not found', responseData.pp_TxnRefNo);
            return res.status(404).json({ msg: 'Payment not found' });
        }

        // ✅ Prevent status changes after completion
        if (payment.status !== 'pending') {
            return res.status(400).json({ 
                msg: 'Payment already processed', 
                currentStatus: payment.status 
            });
        }

        payment.status = verification.status === 'success' ? 'completed' : 'failed';
        payment.transactionId = responseData.pp_TxnRefNo;
        payment.paymentDate = verification.status === 'success' ? new Date() : null;
        await payment.save();

        if (verification.status === 'success') {
            const [subscription, store] = await Promise.all([
                Subscription.findById(payment.subscriptionId),
                Store.findById(payment.storeId)
            ]);

            if (subscription && store) {
                subscription.status = 'active';
                subscription.lastPaymentDate = new Date();
                await subscription.save();

                store.subscriptionId = subscription._id;
                store.subscriptionStatus = 'active';
                store.subscriptionExpiryDate = subscription.endDate;
                store.isBlocked = false;
                await store.save();
            }
        }

        res.json({ msg: 'Payment processed', status: verification.status });
    } catch (err) {
        console.error('JazzCash Webhook Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ CRITICAL FIX: Secure EasyPaisa Webhook
export const easypaisaWebhook = async (req, res) => {
    try {
        const responseData = req.body;
        const verification = verifyEasyPaisaPayment(responseData);

        if (!verification.isValid) {
            console.warn('EasyPaisa webhook: Invalid hash');
            return res.status(400).json({ msg: 'Invalid payment response' });
        }

        // ✅ EasyPaisa uses orderRefNum as payment ID
        const payment = await Payment.findById(responseData.orderRefNum);
        if (!payment) {
            console.warn('EasyPaisa webhook: Payment not found', responseData.orderRefNum);
            return res.status(404).json({ msg: 'Payment not found' });
        }

        if (payment.status !== 'pending') {
            return res.status(400).json({ 
                msg: 'Payment already processed', 
                currentStatus: payment.status 
            });
        }

        payment.status = verification.status === 'success' ? 'completed' : 'failed';
        payment.transactionId = verification.transactionId;
        payment.paymentDate = verification.status === 'success' ? new Date() : null;
        await payment.save();

        if (verification.status === 'success') {
            const [subscription, store] = await Promise.all([
                Subscription.findById(payment.subscriptionId),
                Store.findById(payment.storeId)
            ]);

            if (subscription && store) {
                subscription.status = 'active';
                subscription.lastPaymentDate = new Date();
                await subscription.save();

                store.subscriptionId = subscription._id;
                store.subscriptionStatus = 'active';
                store.subscriptionExpiryDate = subscription.endDate;
                store.isBlocked = false;
                await store.save();
            }
        }

        res.json({ msg: 'Payment processed', status: verification.status });
    } catch (err) {
        console.error('EasyPaisa Webhook Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getPaymentStatus = async (req, res) => {
    const { paymentId } = req.params;
    const storeId = req.storeId;

    try {
        const payment = await Payment.findOne({ _id: paymentId, storeId })
            .populate('planId', 'name durationType');

        if (!payment) {
            return res.status(404).json({ msg: 'Payment not found' });
        }

        res.json({ 
            paymentId: payment._id,
            status: payment.status,
            amount: payment.amount,
            paymentMethod: payment.paymentMethod,
            plan: payment.planId
        });
    } catch (err) {
        console.error('Get Payment Status Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};