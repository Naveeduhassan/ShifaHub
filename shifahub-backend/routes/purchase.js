import express from 'express';
const router = express.Router();
import { createPurchase, getPurchases, getPurchaseById } from '../controllers/purchaseController.js';
import auth from '../middleware/auth.js';
import checkPermission from '../middleware/checkPermission.js';

router.post('/', auth, checkPermission(['manage_purchases', 'manage_inventory']), createPurchase);
router.get('/', auth, checkPermission(['view_purchases', 'view_inventory']), getPurchases);
router.get('/:id', auth, checkPermission(['view_purchases', 'view_inventory']), getPurchaseById);

export default router;
