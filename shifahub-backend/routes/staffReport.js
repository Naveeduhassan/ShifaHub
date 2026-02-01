// routes/staffReport.js
import express from 'express';
import { protect } from '../middleware/auth.js';
import {
    getStaffPerformance,
    openShift,
    closeShift,
    getOperationalAudit,
    getCurrentShift
} from '../controllers/staffReportController.js';

const router = express.Router();

router.get('/performance', protect, getStaffPerformance);
router.post('/shift/open', protect, openShift);
router.post('/shift/close', protect, closeShift);
router.get('/shift/current', protect, getCurrentShift);
router.get('/audit', protect, getOperationalAudit);

export default router;
