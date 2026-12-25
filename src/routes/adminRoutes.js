const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAdminAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(requireAdminAuth);

router.get('/stats', asyncHandler(adminController.getDashboardStats));
router.post('/products', asyncHandler(adminController.createProduct));
router.put('/products/:id', asyncHandler(adminController.updateProduct));
router.delete('/products/:id', asyncHandler(adminController.deleteProduct));
router.post('/categories', asyncHandler(adminController.createCategory));
router.delete('/categories/:id', asyncHandler(adminController.deleteCategory));
router.get('/orders', asyncHandler(adminController.getAllOrders));
router.put('/orders/:id/status', asyncHandler(adminController.updateOrderStatus));
router.get('/customers', asyncHandler(adminController.getCustomers));

module.exports = router;
