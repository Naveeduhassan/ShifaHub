// controllers/authController.js
import User from '../models/User.js';
import PendingUser from '../models/PendingUser.js';
import Store from '../models/Store.js';
import { createNotification } from '../services/notificationService.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { sendEmail, getTemplate } from '../services/emailService.js';
import crypto from 'crypto';
import { logAudit } from '../services/auditService.js';

// ✅ CRITICAL FIX: Validate role during registration
export const register = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // We don't hash here because User.pre('save') handles it.
    // Storing it in PendingUser momentarily.

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store in PendingUser
    const pendingUser = new PendingUser({
      name,
      email,
      password,
      otpCode: otp,
      otpExpiry
    });

    await pendingUser.save();

    // Send OTP email to the user
    try {
      const template = getTemplate('otp', { otp });
      await sendEmail(email, template.subject, `Your code: ${otp}`, template.html);
    } catch (emailErr) {
      console.error('Failed to send OTP email:', emailErr.message);
    }

    res.json({ msg: 'Verification code sent to your email. Please verify to complete registration.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

export const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  try {
    const pendingUser = await PendingUser.findOne({ email });
    if (!pendingUser) return res.status(404).json({ msg: 'Registration session expired or not found' });

    if (new Date() > pendingUser.otpExpiry) return res.status(400).json({ msg: 'OTP expired' });
    if (otp !== pendingUser.otpCode) return res.status(400).json({ msg: 'Invalid OTP' });

    // Create Final User
    const user = new User({
      name: pendingUser.name,
      email: pendingUser.email,
      password: pendingUser.password, // Already hashed
      role: 'owner',
      emailVerified: true,
      trialStart: new Date(),
      trialEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    // ✅ RECOVERY LOGIC: Check if this owner has an existing orphaned store
    const existingStore = await Store.findOne({ ownerEmail: pendingUser.email });
    if (existingStore) {
      user.storeId = existingStore._id;
      existingStore.ownerId = user._id; // Link to new user ID
      await existingStore.save();
    }

    await user.save();

    // Delete pending record
    await PendingUser.findByIdAndDelete(pendingUser._id);

    // Notify Super Admin(s) about new registration
    try {
      const msg = `${user.name} (${user.email}) verified their email and started a 1-Month free trial.`;
      await createNotification({
        role: 'superAdmin',
        type: 'info',
        title: 'New Store Registered',
        message: msg,
        actionUrl: `/super-admin/stores`
      });
    } catch (saErr) {
      console.error('Failed to notify super admins:', saErr.message);
    }

    // Send welcome notification/email
    try {
      await createNotification({
        recipientId: user._id,
        type: 'welcome',
        title: 'Welcome to ShifaHub',
        message: `Welcome ${user.name || ''}! Your account has been verified.`,
        actionUrl: '/dashboard'
      });
    } catch (wnErr) {
      console.error('Welcome notification failed:', wnErr.message);
    }

    // Generate Token
    const payload = {
      id: user._id,
      role: user.role,
      storeId: user.storeId,
      permissions: user.permissions
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE },
      (err, token) => {
        if (err) throw err;
        res.json({ token, msg: 'Email verified and account created' });
      }
    );
  } catch (err) {
    console.error('Verify OTP Error:', err.message);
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
      permissions: user.permissions // ✅ Include permissions
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE },
      async (err, token) => {
        if (err) throw err;

        // ✅ Log Audit
        await logAudit({
          storeId: user.storeId,
          staffId: user._id,
          action: 'LOGIN',
          details: `${user.name} logged in`,
          req
        });

        res.json({ token });
      }
    );
  } catch (err) {
    console.error('Login Error:', err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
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

      // ✅ Update store recovery email if owner changes it
      if (user.role === 'owner' && user.storeId) {
        await Store.findByIdAndUpdate(user.storeId, { ownerEmail: email.toLowerCase() });
      }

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

// Request password reset
export const requestPasswordReset = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const token = crypto.randomBytes(20).toString('hex');
    user.passwordResetToken = token;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
    const template = getTemplate('password_reset', { resetUrl });
    await sendEmail(user.email, template.subject, `Reset: ${resetUrl}`, template.html);

    res.json({ msg: 'Password reset email sent' });
  } catch (err) {
    console.error('Request Password Reset Error:', err.message);
    res.status(500).send('Server Error');
  }
};

// Reset password using token
export const resetPassword = async (req, res) => {
  const { email, token, newPassword } = req.body;
  try {
    const user = await User.findOne({ email, passwordResetToken: token });
    if (!user) return res.status(400).json({ msg: 'Invalid token or email' });
    if (!user.passwordResetExpires || new Date() > user.passwordResetExpires) {
      return res.status(400).json({ msg: 'Token expired' });
    }

    user.password = newPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    res.json({ msg: 'Password reset successful' });
  } catch (err) {
    console.error('Reset Password Error:', err.message);
    res.status(500).send('Server Error');
  }
};