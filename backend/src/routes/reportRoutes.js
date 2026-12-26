const express = require('express');
const reportController = require('../controllers/reportController');
const requireAuth = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');

const router = express.Router();

router.use(requireAuth, requireRole('admin', 'manager'));
router.get('/summary', reportController.summary);
router.get('/customers', reportController.customers);
router.get('/staff-performance', reportController.staffPerformance);

module.exports = router;
