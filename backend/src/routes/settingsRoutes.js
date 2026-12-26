const express = require('express');
const settingsController = require('../controllers/settingsController');
const requireAuth = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { settingsSchema } = require('../validators/crmValidator');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));
router.get('/', settingsController.get);
router.patch('/', validate(settingsSchema), settingsController.update);

module.exports = router;
