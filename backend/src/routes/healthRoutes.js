const express = require('express');

const router = express.Router();

// GET /api/health — minimal public health check
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SCMS API is running',
    data: {
      status: 'ok',
      database: 'not_configured_week1',
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = router;
