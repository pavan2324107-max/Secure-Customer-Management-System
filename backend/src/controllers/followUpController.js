const asyncHandler = require('../utils/asyncHandler');
const followUpService = require('../services/followUpService');

const createForCustomer = asyncHandler(async (req, res) => {
  const followUp = await followUpService.createFollowUp(req.user, req.params.id, req.body, req.ip);
  res.status(201).json({
    success: true,
    message: 'Follow-up scheduled successfully',
    data: followUp,
  });
});

const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await followUpService.listFollowUps(req.user, req.query);
  res.status(200).json({
    success: true,
    message: 'Follow-ups fetched successfully',
    data: items,
    pagination,
  });
});

const update = asyncHandler(async (req, res) => {
  const followUp = await followUpService.updateFollowUp(req.user, req.params.id, req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'Follow-up updated successfully',
    data: followUp,
  });
});

module.exports = { createForCustomer, list, update };
