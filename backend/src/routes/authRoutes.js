const express = require('express');
const authController = require('../controllers/authController');
const requireAuth = require('../middleware/auth');
const requireDb = require('../middleware/requireDb');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authLimiter, requireDb, validate(registerSchema), authController.register);
router.post('/login', authLimiter, requireDb, validate(loginSchema), authController.login);
router.post(
  '/forgot-password',
  authLimiter,
  requireDb,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authLimiter,
  requireDb,
  validate(resetPasswordSchema),
  authController.resetPassword
);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);
router.patch('/me', requireAuth, validate(updateProfileSchema), authController.updateMe);
router.patch(
  '/change-password',
  requireAuth,
  validate(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
