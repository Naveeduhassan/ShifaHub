import express from 'express';
import checkPermission from '../middleware/checkPermission.js';
import { processReturn, getReturns, generateReturnPDF } from '../controllers/returnController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Apply auth middleware to all routes
router.use(auth);

// Post a new return
router.post('/', checkPermission(['manage_sales', 'manage_medicines']), processReturn);

// Get returns history
router.get('/', checkPermission(['manage_sales', 'view_reports']), getReturns);

// Generate Return PDF
router.get('/:id/pdf', checkPermission(['manage_sales']), generateReturnPDF);

export default router;
