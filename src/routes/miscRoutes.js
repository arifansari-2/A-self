const express = require('express');
const router = express.Router();
const wishlistController = require('../controllers/wishlistController');
const miscController = require('../controllers/miscController');
const { requireUserAuth } = require('../middleware/auth');
const { upload } = require('../utils/storage');
const { asyncHandler } = require('../middleware/errorHandler');

router.get('/wishlist', requireUserAuth, asyncHandler(wishlistController.getWishlist));
router.post('/wishlist/toggle', requireUserAuth, asyncHandler(wishlistController.toggleWishlist));

router.post('/contact', asyncHandler(miscController.submitContact));
router.post('/newsletter', asyncHandler(miscController.subscribeNewsletter));
router.post('/upload', upload.single('image'), asyncHandler(miscController.uploadImage));

module.exports = router;
