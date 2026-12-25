const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { optionalUserAuth, requireUserAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.post('/', optionalUserAuth, asyncHandler(orderController.createOrder));
router.get('/my', requireUserAuth, asyncHandler(orderController.getMyOrders));
router.get('/:orderNumber', optionalUserAuth, asyncHandler(orderController.getOrderByNumber));

module.exports = router;
