// routes/ledger.js
import express from 'express';
import {
    getCustomerLedger,
    addCustomerPayment,
    getSupplierLedger,
    addSupplierPayment,
    deleteLedgerEntry
} from '../controllers/ledgerController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// Customer Ledger
router.get('/customer/:customerId', authorize('owner', 'manager', 'salesman'), getCustomerLedger);
router.post('/customer/payment', authorize('owner', 'manager', 'salesman'), addCustomerPayment);
router.delete('/customer/entry/:id', authorize('owner', 'manager'), deleteLedgerEntry);

// Supplier Ledger
router.get('/supplier/:supplierId', authorize('owner', 'manager'), getSupplierLedger);
router.post('/supplier/payment', authorize('owner', 'manager'), addSupplierPayment);

export default router;
