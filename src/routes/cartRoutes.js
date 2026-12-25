const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { optionalUserAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(optionalUserAuth);

router.get('/', asyncHandler(cartController.getCart));
router.post('/add', asyncHandler(cartController.addToCart));
router.post('/custom', asyncHandler(cartController.addCustomDesignToCart));
router.put('/:id', asyncHandler(cartController.updateCartItem));
router.delete('/:id', asyncHandler(cartController.removeCartItem));

module.exports = router;
