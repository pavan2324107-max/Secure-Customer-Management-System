const FollowUp = require('../models/FollowUp');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const emailService = require('../services/emailService');

const sendReminder = asyncHandler(async (req, res) => {
  const followUp = await FollowUp.findById(req.body.followUpId)
    .populate('customerId', 'customerCode fullName')
    .populate('assignedTo', 'name email');

  if (!followUp) {
    throw new AppError(404, 'NOT_FOUND', 'Follow-up not found');
  }

  const result = await emailService.sendFollowUpReminder(
    followUp.assignedTo,
    followUp,
    followUp.customerId
  );

  if (result.sent) {
    followUp.reminderSent = true;
    await followUp.save();
  }

  res.status(200).json({
    success: true,
    message: result.sent ? 'Reminder email sent' : 'Reminder processed (SMTP unavailable)',
    data: { emailSent: result.sent, reason: result.reason },
  });
});

const testEmail = asyncHandler(async (req, res) => {
  const result = await emailService.sendTestEmail(req.user);
  res.status(200).json({
    success: true,
    message: result.sent ? 'Test email sent' : 'Test email skipped/failed safely',
    data: { emailSent: result.sent, reason: result.reason },
  });
});

module.exports = { sendReminder, testEmail };
