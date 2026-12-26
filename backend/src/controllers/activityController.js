const asyncHandler = require('../utils/asyncHandler');
const { listActivityLogs } = require('../services/activityService');

const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await listActivityLogs(req.query);
  res.status(200).json({
    success: true,
    message: 'Activity logs fetched successfully',
    data: items,
    pagination,
  });
});

module.exports = { list };
