// routes/financialReport.js
import express from 'express';
import { protect } from '../middleware/auth.js';
import {
    getCustomerRiskReport,
    getSupplierAgingReport,
    getFinancialHealthMetrics,
    generateCapitalAuditPDF
} from '../controllers/financialReportController.js';

const router = express.Router();

router.get('/customer-risk', protect, getCustomerRiskReport);
router.get('/supplier-aging', protect, getSupplierAgingReport);
router.get('/health-metrics', protect, getFinancialHealthMetrics);
router.get('/capital-audit-pdf', protect, generateCapitalAuditPDF);

export default router;
