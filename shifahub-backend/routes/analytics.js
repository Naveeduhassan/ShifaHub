import express from 'express';
import protect from '../middleware/auth.js';
import {
    getProfitAndLoss,
    getSalesVelocity,
    getGrowthTrends,
    getBusinessVitality
} from '../controllers/analyticsController.js';

const router = express.Router();

// @route   GET /api/analytics/profit-loss
// @desc    Get Detailed P&L (Gross vs Net)
// @access  Owner
router.get('/profit-loss', protect, getProfitAndLoss);

// @route   GET /api/analytics/inventory-velocity
// @desc    Get Sales Velocity (Fast Movers, Dead Stock)
// @access  Owner
router.get('/inventory-velocity', protect, getSalesVelocity);

// @route   GET /api/analytics/growth-trends
// @desc    Get Multi-month Revenue & Profit trends
// @access  Owner
router.get('/growth-trends', protect, getGrowthTrends);

// @route   GET /api/analytics/vitality
// @desc    Get Advance metrics (Turnover, etc.)
// @access  Owner
router.get('/vitality', protect, getBusinessVitality);

export default router;
