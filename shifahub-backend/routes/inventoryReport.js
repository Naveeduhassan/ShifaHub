import express from 'express';
import protect from '../middleware/auth.js';
import {
    getInventoryValuation,
    getExpiryHeatMap,
    getReorderSuggestions
} from '../controllers/inventoryReportController.js';

const router = express.Router();

// @route   GET /api/inventory-report/valuation
// @desc    Get Detailed Inventory Valuation
// @access  Owner
router.get('/valuation', protect, getInventoryValuation);

// @route   GET /api/inventory-report/expiry-heatmap
// @desc    Get Distribution of stock by months until expiry
// @access  Owner
router.get('/expiry-heatmap', protect, getExpiryHeatMap);

// @route   GET /api/inventory-report/reorder-list
// @desc    Get predictive reorder suggestions
// @access  Owner
router.get('/reorder-list', protect, getReorderSuggestions);

export default router;
