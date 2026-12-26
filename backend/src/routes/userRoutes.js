const express = require('express');
const userController = require('../controllers/userController');
const requireAuth = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { updateRoleSchema, updateStatusSchema } = require('../validators/crmValidator');
const { adminResetPasswordSchema } = require('../validators/authValidator');

const router = express.Router();

router.use(requireAuth);

router.get('/', requireRole('admin', 'manager'), userController.listUsers);
router.patch('/:id/role', requireRole('admin'), validate(updateRoleSchema), userController.updateRole);
router.patch('/:id/status', requireRole('admin'), validate(updateStatusSchema), userController.updateStatus);
router.patch(
  '/:id/reset-password',
  requireRole('admin'),
  validate(adminResetPasswordSchema),
  userController.resetPassword
);

module.exports = router;
