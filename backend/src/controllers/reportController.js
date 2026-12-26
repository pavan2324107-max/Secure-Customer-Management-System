const asyncHandler = require('../utils/asyncHandler');
const reportService = require('../services/reportService');

const summary = asyncHandler(async (_req, res) => {
  const data = await reportService.getSummaryReport();
  res.status(200).json({
    success: true,
    message: 'Summary report generated',
    data,
  });
});

const customers = asyncHandler(async (req, res) => {
  const data = await reportService.getCustomerAnalytics(req.query.months);
  res.status(200).json({
    success: true,
    message: 'Customer analytics generated',
    data,
  });
});

const staffPerformance = asyncHandler(async (req, res) => {
  const data = await reportService.getStaffPerformance(req.user, req.query.role || '');
  res.status(200).json({
    success: true,
    message: 'Staff performance report generated',
    data,
  });
});

module.exports = { summary, customers, staffPerformance };
