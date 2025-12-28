// controllers/authController.js
import User from '../models/User.js';
import { createNotification } from '../services/notificationService.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// ✅ CRITICAL FIX: Validate role during registration
export const register = async (req, res) => {
  const { name, email, password, role, storeId } = req.body;

  // ✅ Only allow valid roles
  const validRoles = ['superAdmin', 'owner', 'staff'];
  if (role && !validRoles.includes(role)) {
    return res.status(400).json({ msg: 'Invalid role' });
  }

  try {
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // SuperAdmin creation restriction
    if (role === 'superAdmin') {
      const existingSuperAdmin = await User.findOne({ role: 'superAdmin' });
      if (existingSuperAdmin) {
        return res.status(403).json({ msg: 'A super admin already exists' });
      }
    }

    user = new User({
      name,
      email,
      password,
      role: role || 'staff',
      storeId: storeId || null,
    });

    await user.save();

    // Send welcome notification + email
    try {
      await createNotification({
        recipientId: user._id,
        role: user.role,
        type: 'welcome',
        title: 'Welcome to ShifaHub',
        message: `Welcome ${user.name || ''}! Your account has been created successfully.`,
        actionUrl: '/dashboard'
      });
    } catch (notifErr) {
      console.error('Welcome notification failed:', notifErr.message);
    }

    const payload = {
      id: user._id,
      role: user.role,
      storeId: user.storeId,
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Login remains unchanged (already secure)
export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    let user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const payload = {
      id: user._id,
      role: user.role,
      storeId: user.storeId,
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Get Current User
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Update Profile
export const updateProfile = async (req, res) => {
  const { name, email, currentPassword, newPassword } = req.body;

  try {
    let user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ msg: 'User not found' });

    // Validate email if changed
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) return res.status(400).json({ msg: 'Email already in use' });
      user.email = email;
    }

    if (name) user.name = name;

    // Handle password change
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ msg: 'Current password is required to set a new one' });
      }
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ msg: 'Incorrect current password' });
      }
      user.password = newPassword; // Mongoose middleware will hash this
    }

    await user.save();
    res.json({ msg: 'Profile updated successfully', user: { name: user.name, email: user.email } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};