const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireUserAuth, requireAdminAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.post('/register', asyncHandler(authController.register));
router.post('/login', asyncHandler(authController.login));
router.post('/logout', asyncHandler(authController.logout));
router.get('/me', requireUserAuth, asyncHandler(authController.getProfile));
router.put('/me', requireUserAuth, asyncHandler(authController.updateProfile));

router.post('/admin/login', asyncHandler(authController.adminLogin));
router.post('/admin/logout', asyncHandler(authController.adminLogout));
router.get('/admin/me', requireAdminAuth, asyncHandler(authController.getAdminProfile));

module.exports = router;
