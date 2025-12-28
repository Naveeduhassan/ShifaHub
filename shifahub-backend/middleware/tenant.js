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
    req.store = store;
    next();
  } catch (err) {
    console.error('Tenant Middleware Error:', err);
    res.status(500).json({ msg: 'Server error loading store context' });
  }
};

export default tenant;