// routes/ledger.js
import express from 'express';
import {
    getCustomerLedger,
    addCustomerPayment,
    getSupplierLedger,
    addSupplierPayment,
    deleteLedgerEntry
} from '../controllers/ledgerController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = express.Router();

router.use(auth, tenant, maintenanceCheck);

// Customer Ledger
router.get('/customer/:customerId', checkPermission(['manage_customers', 'view_financial_reports']), getCustomerLedger);
router.post('/customer/payment', checkPermission('manage_customers'), addCustomerPayment);
router.delete('/customer/entry/:id', checkPermission('delete_records'), deleteLedgerEntry);

// Supplier Ledger
router.get('/supplier/:supplierId', checkPermission(['manage_suppliers', 'view_financial_reports']), getSupplierLedger);
router.post('/supplier/payment', checkPermission('manage_suppliers'), addSupplierPayment);


export default router;
