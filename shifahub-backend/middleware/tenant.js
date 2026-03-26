import Store from '../models/Store.js';

const tenant = async (req, res, next) => {
  if (req.user && req.user.role === 'superAdmin') {
    // Super Admin can access all stores (for management)
    req.storeId = null;
    return next();
  }

  // All other users must have a storeId
  if (!req.user || !req.user.storeId) {
    return res.status(403).json({ msg: 'No store assigned' });
  }

  req.storeId = req.user.storeId;

  // ✅ Fetch Store & Subscription Details for Limit Enforcement
  try {
    const store = await Store.findById(req.storeId)
      .populate({
        path: 'subscriptionId',
        populate: { path: 'planId' }
      });

    if (!store) return res.status(404).json({ msg: 'Store not found' });

    // ✅ CHECK FOR BLOCKING OR EXPIRY
    const isBlocked = store.isBlocked === true;
    const isTrialExpired = store.subscriptionStatus === 'trial' && new Date(store.subscriptionExpiryDate) < new Date();
    const isSubscriptionBlocked = store.subscriptionStatus === 'blocked';

    if (isBlocked || isTrialExpired || isSubscriptionBlocked) {
      // Allow only subscription-related routes (payment, plans) and essential UI context so user can upgrade
      const allowedPaths = [
        '/api/subscription',
        '/api/payments',
        '/api/store/me',
        '/api/notifications',
        '/api/auth/logout'
      ];
      const isAllowed = allowedPaths.some(path => req.originalUrl.startsWith(path));

      if (!isAllowed) {
        return res.status(403).json({
          msg: isTrialExpired ? 'Your free trial has expired. Please subscribe to continue.' : 'Your access is blocked. Please contact support or check your subscription status.',
          status: store.subscriptionStatus,
          isBlocked: true
        });
      }
    }

    req.store = store;
    next();
  } catch (err) {
    console.error('Tenant Middleware Error:', err);
    res.status(500).json({ msg: 'Server error loading store context' });
  }
};

export default tenant;