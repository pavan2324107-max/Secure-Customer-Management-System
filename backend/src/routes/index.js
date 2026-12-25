const express = require('express');
const healthRoutes = require('./healthRoutes');

const router = express.Router();

// Mount domain routers here as each milestone is merged into develop
router.use('/health', healthRoutes);

module.exports = router;
