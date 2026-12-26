const express = require('express');
const notificationController = require('../controllers/notificationController');
const requireAuth = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { reminderSchema } = require('../validators/crmValidator');

const router = express.Router();

router.use(requireAuth);
router.post(
  '/follow-up-reminder',
  requireRole('admin', 'manager'),
  validate(reminderSchema),
  notificationController.sendReminder
);
router.post('/test', requireRole('admin'), notificationController.testEmail);

module.exports = router;
