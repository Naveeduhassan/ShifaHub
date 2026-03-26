import Store from '../models/Store.js';
import Subscription from '../models/Subscription.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';

/**
 * Middleware to check if store subscription is active and has access to a specific feature.
 * @param {string} requiredFeature - The key of the feature to check (optional)
 */
export const subscriptionGuard = (requiredFeature = null) => {
    return async (req, res, next) => {
        try {
            const storeId = req.user.storeId;
            if (!storeId) {
                return res.status(403).json({ msg: 'Access denied. No store associated with this user.' });
            }

            const store = await Store.findById(storeId).populate({
                path: 'subscriptionId',
                populate: { path: 'planId' }
            });

            if (!store) {
                return res.status(404).json({ msg: 'Store not found.' });
            }

            // 0. Bypasses for Essential Renewal Routes
            const allowedPaths = [
                '/api/subscription',
                '/api/payments',
                '/api/auth/logout'
            ];
            const isAllowed = allowedPaths.some(path => req.originalUrl.startsWith(path));
            if (isAllowed) return next();

            // 1. Basic Status Check
            if (store.isBlocked) {
                return res.status(403).json({
                    msg: 'Your store has been blocked by administrators.',
                    status: 'blocked'
                });
            }

            if (store.subscriptionStatus === 'expired') {
                return res.status(403).json({
                    msg: 'Your subscription has expired. Please renew to continue using ShifaHub.',
                    status: 'expired'
                });
            }

            // 2. Feature Check (if specified)
            if (requiredFeature) {
                const planFeatures = store.subscriptionId?.planId?.featureKeys || [];
                const customFeatures = store.enabledFeatures || [];

                const hasAccess = planFeatures.includes(requiredFeature) || customFeatures.includes(requiredFeature);

                if (!hasAccess) {
                    return res.status(403).json({
                        msg: `The '${requiredFeature}' feature is not included in your current plan.`,
                        status: 'feature_locked',
                        required: requiredFeature
                    });
                }
            }

            next();
        } catch (err) {
            console.error('Subscription Guard Error:', err);
            res.status(500).json({ msg: 'Server security error during subscription check.' });
        }
    };
};
