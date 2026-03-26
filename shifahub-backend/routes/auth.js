// routes/auth.js
import express from 'express';
const router = express.Router();
import {
    register, login, getProfile, updateProfile, verifyOtp,
    requestPasswordReset, resetPassword, getCaptcha, refresh, logout,
    setupMfa, activateMfa, verifyMfaLogin
} from '../controllers/authController.js';

import auth from '../middleware/auth.js';


import { body } from 'express-validator';

// Validation Schemas
const validateRegister = [
    body('name').notEmpty().withMessage('Name is required').trim().isLength({ max: 100 }),
    body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

const validateLogin = [
    body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
];

const validateForgot = [
    body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
];

const validateReset = [
    body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('token').notEmpty().withMessage('Reset token is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
];

router.post('/register', validateRegister, register);
router.post('/verify-otp', verifyOtp);
router.post('/forgot', validateForgot, requestPasswordReset);
router.post('/reset-password', validateReset, resetPassword);
router.get('/captcha', getCaptcha);
router.post('/login', validateLogin, login);
router.post('/refresh', refresh);
router.post('/logout', auth, logout);

// MFA Routes
router.post('/mfa/setup', auth, setupMfa);
router.post('/mfa/activate', auth, activateMfa);
router.post('/mfa/verify', verifyMfaLogin);

router.get('/me', auth, getProfile);
router.put('/profile', auth, updateProfile);


export default router;