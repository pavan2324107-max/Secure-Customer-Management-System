const express = require('express');
const activityController = require('../controllers/activityController');
const requireAuth = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));
router.get('/', activityController.list);

module.exports = router;
