const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { optionalUserAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.get('/categories', asyncHandler(productController.getCategories));
router.get('/products', asyncHandler(productController.getProducts));
router.get('/products/:id', asyncHandler(productController.getProductById));
router.post('/products/:id/reviews', optionalUserAuth, asyncHandler(productController.addReview));

module.exports = router;
