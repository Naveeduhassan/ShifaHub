// routes/auth.js
import express from 'express';
const router = express.Router();
import { register, login, getProfile, updateProfile, verifyOtp, requestPasswordReset, resetPassword } from '../controllers/authController.js';
import auth from '../middleware/auth.js';

router.post('/register', register);
router.post('/verify-otp', verifyOtp);
router.post('/forgot', requestPasswordReset);
router.post('/reset-password', resetPassword);
router.post('/login', login);
router.get('/me', auth, getProfile);
router.put('/profile', auth, updateProfile);

export default router;