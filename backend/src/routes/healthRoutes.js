const express = require('express');
const { getDbStatus } = require('../config/db');

const router = express.Router();

router.get('/', (_req, res) => {
  const dbStatus = getDbStatus();
  res.status(200).json({
    success: true,
    message: 'SCMS API is running',
    data: {
      status: 'ok',
      database: dbStatus,
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = router;
