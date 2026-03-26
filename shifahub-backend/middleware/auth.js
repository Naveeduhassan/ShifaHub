// middleware/auth.js (UPDATED)
import jwt from 'jsonwebtoken';
import Store from '../models/Store.js';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '')
    || req.header('x-auth-token');

  if (!token) return res.status(401).json({ msg: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // ✅ OWASP: Check if user exists and is active
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ msg: 'Account not found or deactivated' });
    }

    req.user = user;
    req.userId = user._id;

    // Super Admin: no store restrictions
    if (decoded.role === 'superAdmin') return next();

    // Store users: check subscription status
    if (decoded.storeId) {
      const store = await Store.findById(decoded.storeId);
      if (!store) return res.status(403).json({ msg: 'Store not found' });
      // Allow access - tenant middleware will handle specific blocking and bypasses
    } else {
      // Users without a store have a 1-Month free trial assigned at registration
      const user = await User.findById(decoded.id);
      if (!user) return res.status(403).json({ msg: 'User not found' });
      if (user.trialEnd && new Date() > user.trialEnd) {
        return res.status(403).json({ msg: 'Your free trial has ended. Please subscribe to continue.' });
      }
    }

    next();
  } catch (err) {
    res.status(401).json({ msg: 'Invalid token' });
  }
};



export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ msg: `User role ${req.user.role} is not authorized` });
    }
    next();
  };
};

export default protect;