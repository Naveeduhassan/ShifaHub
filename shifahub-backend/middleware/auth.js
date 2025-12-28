// middleware/auth.js (UPDATED)
import jwt from 'jsonwebtoken';
import Store from '../models/Store.js';

const auth = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '') 
    || req.header('x-auth-token');
  
  if (!token) return res.status(401).json({ msg: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    // Super Admin: no store restrictions
    if (decoded.role === 'superAdmin') return next();

    // Store users: check subscription status
    if (decoded.storeId) {
      const store = await Store.findById(decoded.storeId);
      
      if (!store) return res.status(403).json({ msg: 'Store not found' });
      
      // ONLY block if status is 'blocked'
      if (store.subscriptionStatus === 'blocked') {
        return res.status(403).json({
          msg: 'Your subscription has expired. Please contact support.',
          isBlocked: true,
          subscriptionStatus: store.subscriptionStatus
        });
      }
      
      // Allow access for 'active', 'grace_period', 'trial'
    }

    next();
  } catch (err) {
    res.status(401).json({ msg: 'Invalid token' });
  }
};

export default auth;