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
  deleteCustomer
} from '../controllers/customerController.js';
import auth from '../middleware/auth.js';
import tenant from '../middleware/tenant.js';

const router = Router();

router.use(auth, tenant);

router.post('/', validateCustomer, addCustomer);
router.get('/', getCustomers);
router.get('/:id', getCustomerById);
router.get('/:id/history', getCustomerHistory);
router.put('/:id', validateCustomer, updateCustomer);
router.post('/:id/payment', recordPayment);
router.delete('/:id', deleteCustomer);

export default router;
