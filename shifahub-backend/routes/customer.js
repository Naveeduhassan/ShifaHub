// routes/customer.js
import { Router } from 'express';
import {
  addCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  validateCustomer,
  getCustomerHistory,
  recordPayment,
  deleteCustomer,
  createCustomer,
  getCustomerUdharHistory,
  generateCustomerStatement
} from '../controllers/customerController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';
import tenant from '../middleware/tenant.js';
import { maintenanceCheck } from '../middleware/maintenance.js';

const router = Router();

router.use(auth, tenant, maintenanceCheck);

router.post('/', validateCustomer, checkPermission('manage_customers'), addCustomer);
router.get('/', checkPermission('manage_customers'), getCustomers);
router.get('/:id', checkPermission('manage_customers'), getCustomerById);
router.get('/:id/history', checkPermission('manage_customers'), getCustomerHistory);
router.get('/:id/statement', checkPermission('manage_customers'), generateCustomerStatement);
router.put('/:id', validateCustomer, checkPermission('manage_customers'), updateCustomer);
router.post('/:id/payment', checkPermission('manage_customers'), recordPayment);
router.delete('/:id', checkPermission('delete_records'), deleteCustomer);
// Route for admin to create customers manually
router.post('/create', validateCustomer, checkPermission('manage_customers'), createCustomer);
// Route for getting customer Udhar history
router.get('/:id/udhar-history', checkPermission('manage_customers'), getCustomerUdharHistory);

export default router;
