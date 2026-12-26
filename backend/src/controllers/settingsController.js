const asyncHandler = require('../utils/asyncHandler');
const settingsService = require('../services/settingsService');

const get = asyncHandler(async (_req, res) => {
  const data = await settingsService.getSettings();
  res.status(200).json({
    success: true,
    message: 'Settings fetched successfully',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await settingsService.updateSettings(req.user, req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'Settings updated successfully',
    data,
  });
});

module.exports = { get, update };
