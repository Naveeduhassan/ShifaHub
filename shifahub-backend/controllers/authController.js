// controllers/authController.js
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import PendingUser from '../models/PendingUser.js';
import Store from '../models/Store.js';
import { createNotification } from '../services/notificationService.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { sendEmail, getTemplate } from '../services/emailService.js';
import crypto from 'crypto';
import { logAudit } from '../services/auditService.js';
import { validationResult } from 'express-validator';
import {
  getClientIP,
  recordLoginAttempt,
  checkAccountLock,
  incrementFailedAttempts,
  resetFailedAttempts,
  isNewDeviceOrIP,
  addKnownDeviceAndIP,
  sendSuspiciousLoginAlert,
  generateMathChallenge,
  verifyCaptcha,
  getAttemptsInfo,
  isIPBlocked
} from '../services/securityService.js';
import { checkFailedAuthBurst } from '../services/behaviorDetectionService.js';
import { generateMfaSecret, verifyMfaToken } from '../services/mfaService.js';


// ─── Token Helpers ───
const generateRefreshToken = async (user, req) => {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await RefreshToken.create({
    user: user._id,
    token,
    expiresAt,
    ipAddress: getClientIP(req),
    userAgent: req.headers['user-agent'],
    fingerprint: req.body.deviceFingerprint
  });

  return token;
};

const sendTokenResponse = async (user, statusCode, req, res, securityInfo = {}) => {
  const accessToken = jwt.sign(
    { id: user._id, role: user.role, storeId: user.storeId, permissions: user.permissions },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );

  const refreshToken = await generateRefreshToken(user, req);

  const cookieOptions = {
    httpOnly: true,
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  };

  res.status(statusCode)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json({
      success: true,
      token: accessToken,
      security: securityInfo
    });
};


// ✅ CRITICAL FIX: Validate role during registration
export const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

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

// ═══════════════════════════════════════
// ENHANCED LOGIN (7-Step Security Flow)
// ═══════════════════════════════════════
export const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, captchaToken, captchaAnswer, deviceFingerprint } = req.body;
  const ip = getClientIP(req);
  const userAgent = req.headers['user-agent'] || '';

  try {
    // ─── Step 1: Check IP Blacklist ───
    const ipBlock = await isIPBlocked(ip);
    if (ipBlock.blocked) {
      await recordLoginAttempt({ email, ip, userAgent, fingerprint: deviceFingerprint, success: false, failureReason: 'ip_blocked' });
      return res.status(403).json({
        msg: 'Access denied. Your IP has been temporarily blocked.',
        error: { code: 'IP_BLOCKED', expiresAt: ipBlock.expiresAt }
      });
    }

    // ─── Step 2: Find User ───
    let user = await User.findOne({ email }).select('+password');
    if (!user) {
      await recordLoginAttempt({ email, ip, userAgent, fingerprint: deviceFingerprint, success: false, failureReason: 'account_not_found' });
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // ─── Step 3: Check Account Lock ───
    const lockStatus = checkAccountLock(user);
    if (lockStatus.locked) {
      await recordLoginAttempt({ email, ip, userAgent, fingerprint: deviceFingerprint, success: false, failureReason: 'account_locked' });
      const { captchaRequired } = getAttemptsInfo(user);

      // Generate CAPTCHA for when lockout expires (they'll need it)
      let captcha = null;
      if (captchaRequired) {
        captcha = generateMathChallenge();
      }

      return res.status(423).json({
        msg: 'Account temporarily locked due to too many failed attempts.',
        error: {
          code: 'ACCOUNT_LOCKED',
          lockUntil: lockStatus.lockUntil,
          remainingSeconds: lockStatus.remainingSeconds,
          failedAttempts: user.failedLoginAttempts,
          captchaRequired,
          captcha: captcha ? { question: captcha.question, token: captcha.token } : null
        }
      });
    }

    // ─── Step 4: Check CAPTCHA (if required) ───
    const { captchaRequired, remaining } = getAttemptsInfo(user);
    if (captchaRequired) {
      if (!captchaToken || !captchaAnswer) {
        const captcha = generateMathChallenge();
        return res.status(400).json({
          msg: 'Security verification required. Please solve the CAPTCHA.',
          error: {
            code: 'CAPTCHA_REQUIRED',
            captcha: { question: captcha.question, token: captcha.token },
            attemptsRemaining: remaining
          }
        });
      }

      if (!verifyCaptcha(captchaToken, captchaAnswer)) {
        const captcha = generateMathChallenge();
        await recordLoginAttempt({ email, ip, userAgent, fingerprint: deviceFingerprint, success: false, failureReason: 'captcha_failed' });
        return res.status(400).json({
          msg: 'Incorrect CAPTCHA answer. Please try again.',
          error: {
            code: 'CAPTCHA_FAILED',
            captcha: { question: captcha.question, token: captcha.token },
            attemptsRemaining: remaining
          }
        });
      }
    }

    // ─── Step 5: Validate Password ───
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      // Track failure
      await recordLoginAttempt({ email, ip, userAgent, fingerprint: deviceFingerprint, success: false, failureReason: 'invalid_password' });
      const result = await incrementFailedAttempts(user);

      // Check for brute force burst from this IP
      const burst = await checkFailedAuthBurst(ip);

      // Build response
      const response = {
        msg: 'Invalid credentials',
        error: { code: 'INVALID_CREDENTIALS' }
      };

      // Add attempt info
      const newRemaining = Math.max(5 - result.attempts, 0);
      if (result.attempts >= 3) {
        response.error.attemptsRemaining = newRemaining;
        response.error.warning = `${newRemaining} attempt${newRemaining !== 1 ? 's' : ''} remaining before lockout.`;
      }

      // If now locked, tell them
      if (result.locked) {
        const lockSeconds = Math.ceil((result.lockUntil.getTime() - Date.now()) / 1000);
        response.msg = 'Account locked due to too many failed attempts.';
        response.error.code = 'ACCOUNT_LOCKED';
        response.error.lockUntil = result.lockUntil;
        response.error.remainingSeconds = lockSeconds;

        // Log audit
        await logAudit({
          storeId: user.storeId,
          staffId: user._id,
          action: 'ACCOUNT_LOCKED',
          details: `Account locked after ${result.attempts} failed attempts`,
          metadata: { attempts: result.attempts, ip },
          req
        });
      } else {
        // Log failed login audit
        await logAudit({
          storeId: user.storeId,
          staffId: user._id,
          action: 'LOGIN_FAILED',
          details: `Failed login attempt #${result.attempts}`,
          metadata: { ip, attempt: result.attempts },
          req
        });
      }

      // Generate new CAPTCHA if needed
      if (result.attempts >= 3) {
        const captcha = generateMathChallenge();
        response.error.captchaRequired = true;
        response.error.captcha = { question: captcha.question, token: captcha.token };
      }

      return res.status(400).json(response);
    }

    // ═══════════════════════════════════════
    // LOGIN SUCCESS
    // ═══════════════════════════════════════

    // ─── Step 6: Reset Failed Attempts ───
    await resetFailedAttempts(user);
    await recordLoginAttempt({ email, ip, userAgent, fingerprint: deviceFingerprint, success: true });

    // ─── Step 7: Check New Device / IP ───
    const { isNewIP, isNewDevice } = isNewDeviceOrIP(user, ip, deviceFingerprint);
    const suspiciousLogin = process.env.SUSPICIOUS_LOGIN_ALERT !== 'false';

    if (suspiciousLogin && (isNewIP || isNewDevice) && user.knownIPs?.length > 0) {
      // Only alert if user has previous login history (not first login)
      await sendSuspiciousLoginAlert(user, ip, userAgent, deviceFingerprint);

      await logAudit({
        storeId: user.storeId,
        staffId: user._id,
        action: 'SUSPICIOUS_LOGIN',
        details: `Login from ${isNewIP ? 'new IP' : ''}${isNewIP && isNewDevice ? ' and ' : ''}${isNewDevice ? 'new device' : ''}`,
        metadata: { ip, deviceFingerprint, isNewIP, isNewDevice },
        req
      });
    }

    // Add device/IP to known list
    await addKnownDeviceAndIP(user, ip, deviceFingerprint);

    // Update last login info
    await User.findByIdAndUpdate(user._id, {
      lastLoginAt: new Date(),
      lastLoginIP: ip,
      lastLoginDevice: userAgent?.substring(0, 200)
    });

    // ─── Step 8: MFA Check ───
    if (user.twoFactorEnabled) {
      // Generate a temporary MFA token (valid for 5 mins)
      const mfaToken = jwt.sign(
        { id: user._id, mfaPending: true },
        process.env.MFA_TOKEN_SECRET || 'mfa_temp_secret',
        { expiresIn: '5m' }
      );

      return res.json({
        success: true,
        mfaRequired: true,
        mfaToken,
        msg: 'Two-factor authentication required. Please enter your code.'
      });
    }

    // ─── Send Response with Access and Refresh Tokens ───
    await sendTokenResponse(user, 200, req, res, { isNewDevice, isNewIP });

  } catch (err) {

    console.error('Login Error:', err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
};

// ═══════════════════════════════════════
// TOKEN REFRESH (HttpOnly Cookie)
// ═══════════════════════════════════════
export const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return res.status(401).json({ msg: 'No refresh token, authorization denied' });
    }

    // Find and validate token in DB
    const savedToken = await RefreshToken.findOne({ token: refreshToken }).populate('user');

    if (!savedToken || savedToken.expiresAt < new Date()) {
      if (savedToken) await RefreshToken.deleteOne({ _id: savedToken._id });
      res.clearCookie('refreshToken');
      return res.status(401).json({ msg: 'Invalid or expired refresh token' });
    }

    const { user } = savedToken;
    if (!user) {
      return res.status(401).json({ msg: 'User not found' });
    }

    // OPTIONAL: Security check — fingerprint or IP change?
    const currentFingerprint = req.body.deviceFingerprint || req.headers['x-device-fingerprint'];
    if (savedToken.fingerprint && currentFingerprint && savedToken.fingerprint !== currentFingerprint) {
      // Risk of token theft!
      await RefreshToken.deleteOne({ _id: savedToken._id });
      res.clearCookie('refreshToken');
      return res.status(401).json({ msg: 'Security breach detected: Fingerprint mismatch. Please login again.' });
    }

    // Generate NEW access token
    const accessToken = jwt.sign(
      { id: user._id, role: user.role, storeId: user.storeId, permissions: user.permissions },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );

    // Rotate refresh token? (Optional but safer)
    // For now, keep existing one to avoid edge cases with parallel requests

    res.json({ token: accessToken });
  } catch (err) {
    console.error('Refresh Error:', err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
};

// ═══════════════════════════════════════
// MFA ENDPOINTS
// ═══════════════════════════════════════

/**
 * Step 1: Request QR Code (User must be logged in)
 */
export const setupMfa = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    if (user.twoFactorEnabled) {
      return res.status(400).json({ msg: 'MFA is already enabled' });
    }

    const { base32, qrCodeUrl } = await generateMfaSecret(user.email);

    // Temporarily store secret (but don't enable yet)
    user.twoFactorSecret = base32;
    await user.save();

    res.json({
      success: true,
      qrCodeUrl,
      secret: base32 // Fallback for manual entry
    });
  } catch (err) {
    res.status(500).json({ msg: 'MFA Setup Error', error: err.message });
  }
};

/**
 * Step 2: Verify and Enable
 */
export const activateMfa = async (req, res) => {
  const { code } = req.body;
  try {
    const user = await User.findById(req.user.id).select('+twoFactorSecret');
    if (!user?.twoFactorSecret) {
      return res.status(400).json({ msg: 'MFA setup not initiated' });
    }

    const isValid = verifyMfaToken(user.twoFactorSecret, code);
    if (!isValid) {
      return res.status(400).json({ msg: 'Invalid MFA code' });
    }

    user.twoFactorEnabled = true;
    await user.save();

    res.json({ success: true, msg: 'Two-factor authentication enabled successfully' });
  } catch (err) {
    res.status(500).json({ msg: 'MFA Activation Error', error: err.message });
  }
};

/**
 * Step 3: Login Verification
 */
export const verifyMfaLogin = async (req, res) => {
  const { mfaToken, code } = req.body;
  const ip = getClientIP(req);

  try {
    if (!mfaToken || !code) {
      return res.status(400).json({ msg: 'Missing MFA token or code' });
    }

    // Verify temp token
    const decoded = jwt.verify(mfaToken, process.env.MFA_TOKEN_SECRET || 'mfa_temp_secret');
    if (!decoded.mfaPending) {
      return res.status(401).json({ msg: 'Invalid MFA session' });
    }

    const user = await User.findById(decoded.id).select('+twoFactorSecret');
    if (!user) return res.status(404).json({ msg: 'User not found' });

    // Verify code
    const isValid = verifyMfaToken(user.twoFactorSecret, code);
    if (!isValid) {
      // Record failure
      await recordLoginAttempt({ email: user.email, ip, success: false, failureReason: 'mfa_failed' });
      return res.status(400).json({ msg: 'Invalid MFA code' });
    }

    // Success! Log success and send full tokens
    await recordLoginAttempt({ email: user.email, ip, success: true });
    await resetFailedAttempts(user);

    // Update last login
    await User.findByIdAndUpdate(user._id, {
      lastLoginAt: new Date(),
      lastLoginIP: ip
    });

    await sendTokenResponse(user, 200, req, res, { mfaVerified: true });

  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ msg: 'MFA session expired. Please login again.' });
    }
    console.error('MFA Login Verification Error:', err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
};


// ═══════════════════════════════════════
// LOGOUT
// ═══════════════════════════════════════
export const logout = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (refreshToken) {
      // Delete token from DB
      await RefreshToken.deleteOne({ token: refreshToken });
    }

    // Clear cookie
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

    // Log logout audit
    if (req.user) {
      await logAudit({
        storeId: req.user.storeId,
        staffId: req.user.id,
        action: 'LOGOUT',
        details: 'User logged out',
        req
      });
    }

    res.json({ success: true, msg: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout Error:', err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
};

// ═══════════════════════════════════════
// CAPTCHA ENDPOINT (for refreshing)
// ═══════════════════════════════════════
export const getCaptcha = (req, res) => {
  const captcha = generateMathChallenge();
  res.json({ question: captcha.question, token: captcha.token });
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

    if (typeof req.body.hasCompletedOnboarding !== 'undefined') {
      user.hasCompletedOnboarding = req.body.hasCompletedOnboarding;
    }

    await user.save();
    res.json({ msg: 'Profile updated successfully', user: { name: user.name, email: user.email, hasCompletedOnboarding: user.hasCompletedOnboarding } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Request password reset
export const requestPasswordReset = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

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
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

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