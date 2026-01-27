// routes/legal.js
import { Router } from 'express';
import { getPolicy, updatePolicy, getAllPolicies } from '../controllers/policyController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

// Publicly readable
router.get('/:type', getPolicy);

// Super Admin Only
router.get('/', protect, authorize('superAdmin'), getAllPolicies);
router.put('/:type', protect, authorize('superAdmin'), updatePolicy);

export default router;
