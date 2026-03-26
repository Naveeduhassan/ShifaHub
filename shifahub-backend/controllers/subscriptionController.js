// controllers/subscriptionController.js
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import Subscription from '../models/Subscription.js';
import Payment from '../models/Payment.js';
import Store from '../models/Store.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { createNotification } from '../services/notificationService.js';
import { sendEmail, getTemplate } from '../services/emailService.js';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import crypto from 'crypto';
import fs from 'fs';
import moment from 'moment';

// ============ HELPERS ============
const activateSubscription = async (paymentId) => {
    const payment = await Payment.findById(paymentId);
    if (!payment || payment.status !== 'pending') return false;

    payment.status = 'completed';
    payment.paymentDate = new Date();
    await payment.save();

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

        // Notify and email store owner
        try {
            await createNotification({
                storeId: store._id,
                recipientId: store.ownerId,
                role: 'owner',
                type: 'info',
                title: 'Subscription Activated',
                message: `Your payment has been verified and subscription is now active until ${subscription.endDate.toDateString()}`,
                actionUrl: '/subscription',
                sendEmail: true
            });
        } catch (notifErr) {
            console.error('Failed to notify owner after subscription activation:', notifErr.message);
        }
        return true;
    }
    return false;
};

// ============ SUPER ADMIN FUNCTIONS ============

export const createPlan = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { name, duration, durationType, price, features, maxStaff, maxMedicines, isActive = true } = req.body;

    try {
        const plan = new SubscriptionPlan({
            name,
            duration,
            durationType,
            price,
            features: features || [],
            maxStaff: maxStaff || 2,
            maxMedicines: maxMedicines || 500,
            isActive
        });

        await plan.save();
        res.status(201).json({ msg: 'Subscription plan created successfully', plan });
    } catch (err) {
        console.error('Create Plan Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getAllPlans = async (req, res) => {
    try {
        // Super Admin sees all plans
        const plans = await SubscriptionPlan.find().sort({ price: 1 });
        res.json({ plans });
    } catch (err) {
        console.error('Get Plans Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const updatePlan = async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    try {
        const plan = await SubscriptionPlan.findByIdAndUpdate(id, updates, { new: true });
        if (!plan) {
            return res.status(404).json({ msg: 'Plan not found' });
        }
        res.json({ msg: 'Plan updated successfully', plan });
    } catch (err) {
        console.error('Update Plan Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const deletePlan = async (req, res) => {
    const { id } = req.params;

    try {
        const plan = await SubscriptionPlan.findById(id);
        if (!plan) {
            return res.status(404).json({ msg: 'Plan not found' });
        }

        // Check if any active subscriptions are using this plan (optional safety)
        const activeUsage = await Subscription.findOne({ planId: id, status: 'active' });
        if (activeUsage) {
            return res.status(400).json({ msg: 'Cannot delete plan: active subscriptions are currently using it' });
        }

        await SubscriptionPlan.findByIdAndDelete(id);
        res.json({ msg: 'Plan deleted successfully' });
    } catch (err) {
        console.error('Delete Plan Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ NEW: Super Admin - Update Subscription
export const updateSubscription = async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    try {
        const subscription = await Subscription.findById(id);
        if (!subscription) return res.status(404).json({ msg: 'Subscription not found' });

        // Apply allowed updates only
        const allowed = ['status', 'endDate', 'autoRenew', 'gracePeriodDays', 'nextPaymentDate', 'planId'];
        allowed.forEach((field) => {
            if (updates[field] !== undefined) {
                // convert date strings to Date objects where appropriate
                if (['endDate', 'nextPaymentDate'].includes(field)) {
                    subscription[field] = updates[field] ? new Date(updates[field]) : null;
                } else {
                    subscription[field] = updates[field];
                }
            }
        });

        // persist changes
        await subscription.save();

        // Reflect changes on the store
        const store = await Store.findById(subscription.storeId);
        if (store) {
            if (subscription.status === 'active') {
                store.subscriptionId = subscription._id;
                store.subscriptionStatus = 'active';
                store.subscriptionExpiryDate = subscription.endDate || store.subscriptionExpiryDate;
                store.isBlocked = false;
                store.gracePeriodEndDate = null;
            } else if (subscription.status === 'grace_period') {
                store.subscriptionStatus = 'grace_period';
                // if gracePeriodDays is set on subscription, compute gracePeriodEndDate
                if (subscription.gracePeriodDays) {
                    store.gracePeriodEndDate = new Date(subscription.endDate.getTime() + subscription.gracePeriodDays * 24 * 60 * 60 * 1000);
                }
                store.isBlocked = false;
            } else if (subscription.status === 'expired' || subscription.status === 'blocked') {
                store.subscriptionStatus = subscription.status;
                store.subscriptionExpiryDate = subscription.endDate || store.subscriptionExpiryDate;
                store.isBlocked = true;
            }
            await store.save();

            // Notify store owner about the change (standardized)
            try {
                await createNotification({
                    storeId: store._id,
                    recipientId: store.ownerId,
                    role: 'owner',
                    type: 'subscription_expiring', // or generic 'info' but we map to subscription
                    title: 'Subscription Updated',
                    message: `Your subscription status is now ${subscription.status}`,
                    actionUrl: '/subscription',
                    sendEmail: true // This will now handle routing internally
                });
            } catch (notifErr) {
                console.error('Notification Error:', notifErr.message);
            }
        }

        res.json({ msg: 'Subscription updated successfully', subscription });
    } catch (err) {
        console.error('Update Subscription Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
// ✅ CRITICAL FIX: Assign Plan with Grace Period Support
export const assignPlanToStore = async (req, res) => {
    const { storeId, planId } = req.body;

    try {
        const [plan, store] = await Promise.all([
            SubscriptionPlan.findById(planId),
            Store.findById(storeId)
        ]);

        if (!plan) return res.status(404).json({ msg: 'Plan not found' });
        if (!store) return res.status(404).json({ msg: 'Store not found' });

        // Calculate dates
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + plan.duration);

        // Create subscription
        const subscription = new Subscription({
            storeId,
            planId,
            startDate,
            endDate,
            status: 'active',
            autoRenew: false,
            gracePeriodDays: 7, // Default grace period
            nextPaymentDate: endDate
        });

        await subscription.save();

        // Update store
        store.subscriptionId = subscription._id;
        store.subscriptionStatus = 'active';
        store.subscriptionExpiryDate = endDate;
        store.gracePeriodEndDate = null; // Clear previous grace period
        store.isBlocked = false;
        await store.save();

        res.status(201).json({
            msg: 'Plan assigned successfully',
            subscription
        });
    } catch (err) {
        console.error('Assign Plan Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getAllSubscriptions = async (req, res) => {
    try {
        const subscriptions = await Subscription.find()
            .populate('storeId', 'name address phone subscriptionStatus')
            .populate('planId', 'name price durationType')
            .sort({ createdAt: -1 });

        res.json({ subscriptions });
    } catch (err) {
        console.error('Get Subscriptions Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getAllPayments = async (req, res) => {
    try {
        const payments = await Payment.find()
            .populate('storeId', 'name phone')
            .populate('planId', 'name price')
            .sort({ createdAt: -1 });
        res.json({ payments });
    } catch (err) {
        console.error('Get All Payments Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ============ STORE OWNER FUNCTIONS ============

export const getMySubscription = async (req, res) => {
    // Support both store-based subscriptions and self-registered user trials
    const storeId = req.storeId || (req.user && req.user.storeId);

    try {
        if (storeId) {
            // Get all relevant subscriptions (Active/Grace first, then Pending)
            const allSubs = await Subscription.find({
                storeId,
                status: { $in: ['active', 'grace_period', 'pending'] }
            })
                .populate('planId', 'name price durationType features maxStaff')
                .sort({ status: 1, createdAt: -1 }); // 'active' sorts before 'pending'

            if (allSubs.length === 0) {
                // Check if they are in trial mode (store is trial)
                const store = await Store.findById(storeId);
                if (store && store.subscriptionStatus === 'trial') {
                    const now = new Date();
                    const daysRemaining = Math.max(0, Math.ceil((new Date(store.subscriptionExpiryDate) - now) / (1000 * 60 * 60 * 24)));
                    return res.json({
                        subscription: null,
                        status: 'trial',
                        daysRemaining,
                        isExpiringSoon: daysRemaining <= 7,
                        isTrial: true,
                        expiryDate: store.subscriptionExpiryDate
                    });
                }
                return res.json({ subscription: null, status: 'none', msg: 'No subscription found' });
            }

            // The first one is our "Main" plan (either Active or Pending-if-none-else)
            const subscription = allSubs[0];
            const hasPendingRenewal = allSubs.some(s => s.status === 'pending' && s._id.toString() !== subscription._id.toString());
            const activeRenewal = allSubs.find(s => s.status === 'pending');

            const now = new Date();
            const daysRemaining = subscription.endDate ? Math.ceil((subscription.endDate - now) / (1000 * 60 * 60 * 24)) : 0;
            const isExpiringSoon = daysRemaining <= 7;

            let currentStatus = subscription.status;

            // Check for grace period expiry
            if (currentStatus === 'grace_period' && subscription.gracePeriodEndDate && subscription.gracePeriodEndDate < now) {
                currentStatus = 'expired';
                await Store.findByIdAndUpdate(storeId, { subscriptionStatus: 'expired', isBlocked: true });
                await Subscription.findByIdAndUpdate(subscription._id, { status: 'expired' });
            }

            return res.json({
                subscription,
                status: currentStatus,
                daysRemaining,
                isExpiringSoon,
                isTrial: false,
                pendingRenewal: hasPendingRenewal || (subscription.status === 'pending' ? subscription : null)
            });
        }

        // No store attached -> user-level trial
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        if (!user.trialStart || !user.trialEnd) {
            return res.json({ subscription: null, status: 'none', msg: 'No trial or subscription found' });
        }

        const now = new Date();
        const daysRemaining = Math.ceil((user.trialEnd - now) / (1000 * 60 * 60 * 24));
        const isExpired = now > user.trialEnd;

        res.json({
            subscription: null,
            status: isExpired ? 'expired' : 'trial',
            daysRemaining: isExpired ? 0 : daysRemaining,
            isTrial: true,
            trialStart: user.trialStart,
            trialEnd: user.trialEnd
        });
    } catch (err) {
        console.error('Get My Subscription Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Start free trial and create a store for the owner (onboarding)
export const startTrial = async (req, res) => {
    const { name, address, phone } = req.body;

    if (!name || !address || !phone) return res.status(400).json({ msg: 'Store name, address and phone are required' });

    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        // Prevent starting trial if user already has a store
        if (user.storeId) return res.status(400).json({ msg: 'Store already exists for this user' });

        // Create store
        const store = new Store({
            name,
            address,
            phone,
            ownerId: user._id,
            ownerEmail: user.email, // ✅ Save for recovery
            subscriptionStatus: 'trial',
            isBlocked: false
        });

        // Set trial dates on both user and store - Now 30 Days (1 Month)
        const startDate = new Date();
        const endDate = new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);

        store.subscriptionExpiryDate = endDate;
        await store.save();

        // Create a lightweight subscription record for tracking the trial
        const subscription = new Subscription({
            storeId: store._id,
            planId: null,
            startDate,
            endDate,
            status: 'active',
            autoRenew: false
        });
        await subscription.save();

        // Link store to user
        user.storeId = store._id;
        user.trialStart = startDate;
        user.trialEnd = endDate;
        await user.save();

        // Link subscription to store
        store.subscriptionId = subscription._id;
        await store.save();

        // Send welcome/trial started email
        try {
            const template = getTemplate('trial_started', { name: store.name, endDate: endDate.toISOString() });
            if (user.email) await sendEmail(user.email, template.subject, `Your free trial ends ${endDate.toDateString()}`, template.html);
        } catch (emailErr) {
            console.error('Failed to send trial start email:', emailErr.message);
        }

        // Return updated token including storeId so frontend can use tenant routes
        const payload = { id: user._id, role: user.role, storeId: user.storeId };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE }, (err, token) => {
            if (err) {
                console.error('JWT sign error after startTrial:', err.message);
                return res.status(201).json({ msg: 'Trial started', store, subscription });
            }
            res.status(201).json({ msg: 'Trial started', store, subscription, token });
        });
    } catch (err) {
        console.error('Start Trial Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getAvailablePlans = async (req, res) => {
    try {
        // ✅ Only show active plans to store owners
        const plans = await SubscriptionPlan.find({ isActive: true }).sort({ price: 1 });
        res.json({ plans });
    } catch (err) {
        console.error('Get Available Plans Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ CRITICAL FIX: Secure Manual Payment Request
export const requestManualPayment = async (req, res) => {
    const { planId, transactionId, notes } = req.body;
    const storeId = req.storeId;

    // ✅ Validate inputs
    if (!storeId) return res.status(403).json({ msg: 'Store ID lookup failed. Please re-login.' });
    if (!planId) return res.status(400).json({ msg: 'Plan ID is required' });
    if (!transactionId) return res.status(400).json({ msg: 'Transaction ID is required' });

    try {
        if (!planId.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ msg: 'Invalid Plan ID' });
        }

        const plan = await SubscriptionPlan.findById(planId);
        if (!plan) return res.status(404).json({ msg: 'Plan not found' });

        // ✅ Prevent duplicate transaction IDs
        const existingPayment = await Payment.findOne({ transactionId });
        if (existingPayment) {
            return res.status(400).json({ msg: 'Transaction ID already used' });
        }

        // ✅ SMART DATE CALCULATION (Stacking support)
        let startDate = new Date();

        // If they already have an active subscription, start the new one after the current one expires
        const currentActive = await Subscription.findOne({
            storeId,
            status: 'active',
            endDate: { $gt: new Date() }
        }).sort({ endDate: -1 });

        if (currentActive) {
            startDate = new Date(currentActive.endDate);
        }

        const endDate = moment(startDate);
        switch (plan.durationType) {
            case 'monthly': endDate.add(plan.duration, 'months'); break;
            case '3-months': endDate.add(plan.duration * 3, 'months'); break;
            case '6-months': endDate.add(plan.duration * 6, 'months'); break;
            case 'yearly': endDate.add(plan.duration, 'years'); break;
            default: endDate.add(plan.duration, 'months');
        }

        // Create subscription (pending admin verification)
        const subscription = new Subscription({
            storeId,
            planId,
            startDate,
            endDate: endDate.toDate(),
            status: 'pending',
            nextPaymentDate: endDate.toDate()
        });

        await subscription.save();

        // Create payment record
        const payment = new Payment({
            storeId,
            subscriptionId: subscription._id,
            planId,
            amount: plan.price,
            paymentMethod: 'manual',
            transactionId,
            status: 'pending',
            transactionId,
            status: 'pending',
            notes,
            receiptUrl: req.file ? req.file.path.replace(/\\/g, '/') : null, // ✅ Fix Windows paths
            senderPhone: req.body.senderPhone, // ✅ Save sender info
            senderEmail: req.body.senderEmail
        });

        await payment.save();

        // ✅ FRAUD DETECTION & AUTO-VERIFICATION
        let isHighRisk = false;
        let riskReason = '';
        let proofHash = null;

        // 1. Check for Duplicate Screenshot (prevents reusing same proof)
        if (req.file) {
            try {
                const fileBuffer = fs.readFileSync(req.file.path);
                proofHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

                const duplicateProof = await Payment.findOne({
                    proofHash,
                    status: { $in: ['completed', 'pending'] }
                });

                if (duplicateProof) {
                    isHighRisk = true;
                    riskReason = 'Duplicate screenshot detected';
                }
            } catch (hashErr) {
                console.error('Hashing error:', hashErr);
            }
        }

        // 2. Validate TRX ID Pattern (Standard EP/JC are numeric 10-12 digits)
        const isNumeric = /^\d+$/.test(transactionId);
        if (!isNumeric || transactionId.length < 9 || transactionId.length > 15) {
            isHighRisk = true;
            riskReason = riskReason ? `${riskReason} | Suspicious TRX ID` : 'Suspicious TRX ID';
        }

        // 3. Check Store Reputation
        const previousFailures = await Payment.countDocuments({ storeId, status: 'failed' });
        if (previousFailures >= 3) {
            isHighRisk = true;
            riskReason = riskReason ? `${riskReason} | Poor payment history` : 'Poor payment history';
        }

        // Update payment with risk assessment
        payment.proofHash = proofHash;
        payment.isHighRisk = isHighRisk;
        payment.riskReason = riskReason;
        await payment.save();

        // 4. Auto-Verification
        let isAutoApproved = false;
        // Disabled per request: Manual approval REQUIRED for all payments.

        // Notify Super Admins (Always required now)
        const store = await Store.findById(storeId);
        try {
            const superAdmins = await User.find({ role: 'superAdmin' });
            const riskSuffix = isHighRisk ? ` (⚠️ HIGH RISK: ${riskReason})` : '';
            const noteMsg = `Payment request from ${store?.name || 'Store'} for ${plan.name} plan${riskSuffix}`;

            for (const sa of superAdmins) {
                await Notification.create({
                    role: 'superAdmin',
                    recipientId: sa._id,
                    type: 'payment_received',
                    title: isHighRisk ? '⚠️ High Risk Payment' : 'New Payment Request',
                    message: noteMsg,
                    actionUrl: '/admin/payments'
                });
            }
        } catch (notifyErr) {
            console.error('Failed to notify super admins:', notifyErr.message);
        }

        res.status(201).json({
            msg: isAutoApproved
                ? 'Payment automatically verified. Your subscription is now active!'
                : 'Payment request submitted. Awaiting admin verification.',
            paymentId: payment._id,
            subscriptionId: subscription._id,
            isAutoApproved
        });
    } catch (err) {
        console.error('Request Manual Payment Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const getPaymentHistory = async (req, res) => {
    const storeId = req.storeId;

    try {
        const payments = await Payment.find({ storeId })
            .populate('planId', 'name durationType')
            .sort({ createdAt: -1 });

        res.json({ payments });
    } catch (err) {
        console.error('Get Payment History Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ CRITICAL FIX: Secure Manual Payment Verification
export const verifyManualPayment = async (req, res) => {
    const { paymentId } = req.params;
    const { status } = req.body;

    if (!['completed', 'failed'].includes(status)) {
        return res.status(400).json({ msg: 'Invalid status. Use "completed" or "failed"' });
    }

    try {
        if (status === 'completed') {
            const success = await activateSubscription(paymentId);
            if (!success) return res.status(404).json({ msg: 'Payment not found or already processed' });
            return res.json({ msg: 'Payment verified and subscription activated' });
        }

        // Handle failure
        const payment = await Payment.findById(paymentId);
        if (!payment) return res.status(404).json({ msg: 'Payment not found' });

        payment.status = 'failed';
        await payment.save();

        // Notify owner
        const store = await Store.findById(payment.storeId);
        if (store) {
            await createNotification({
                storeId: store._id,
                recipientId: store.ownerId,
                role: 'owner',
                type: 'error',
                title: 'Payment Rejected',
                message: 'Your payment verification failed. Please check your transaction details and try again.',
                severity: 'critical'
            });
        }

        res.json({ msg: 'Payment marked as failed' });
    } catch (err) {
        console.error('Verify Payment Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const deletePayment = async (req, res) => {
    try {
        const payment = await Payment.findByIdAndDelete(req.params.id);
        if (!payment) return res.status(404).json({ msg: 'Payment not found' });

        // Also delete the associated subscription if it was pending
        if (payment.status === 'pending') {
            await Subscription.findByIdAndDelete(payment.subscriptionId);
        }

        res.json({ msg: 'Payment and associated pending subscription deleted' });
    } catch (err) {
        console.error('Delete Payment Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const bulkDeletePayments = async (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ msg: 'Invalid IDs' });

    try {
        const payments = await Payment.find({ _id: { $in: ids } });
        const pendingSubscriptionIds = payments
            .filter(p => p.status === 'pending')
            .map(p => p.subscriptionId);

        await Promise.all([
            Payment.deleteMany({ _id: { $in: ids } }),
            Subscription.deleteMany({ _id: { $in: pendingSubscriptionIds } })
        ]);

        res.json({ msg: `${ids.length} payments deleted successfully` });
    } catch (err) {
        console.error('Bulk Delete Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

export const deleteSubscription = async (req, res) => {
    const { id } = req.params;
    try {
        const subscription = await Subscription.findById(id);
        if (!subscription) return res.status(404).json({ msg: 'Subscription not found' });

        // Delete associated payments
        await Payment.deleteMany({ subscriptionId: id });

        // Reset store status if active
        const store = await Store.findById(subscription.storeId);
        if (store) {
            store.subscriptionStatus = 'expired';
            store.isBlocked = true;
            store.subscriptionId = null;
            await store.save();
        }

        await Subscription.findByIdAndDelete(id);
        res.json({ msg: 'Subscription deleted successfully' });
    } catch (err) {
        console.error('Delete Subscription Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Validation middleware
export const validatePlan = [
    body('name').notEmpty().withMessage('Plan name is required'),
    body('duration').isInt({ min: 1 }).withMessage('Duration must be at least 1 day'),
    body('durationType').isIn(['monthly', '3-months', '6-months', 'yearly']).withMessage('Invalid duration type'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number')
];