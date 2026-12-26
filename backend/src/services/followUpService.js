const FollowUp = require('../models/FollowUp');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { assertValidObjectId } = require('../utils/objectId');
const { getManagedUserIds } = require('../middleware/authorize');
const { getCustomerById } = require('./customerService');
const { sendFollowUpReminder } = require('./emailService');
const { recordActivity } = require('./activityService');

async function createFollowUp(user, customerId, data, ipAddress) {
  const customer = await getCustomerById(user, customerId);
  const assignedTo = user.role === 'staff' ? user._id : data.assignedTo || user._id;

  const followUp = await FollowUp.create({
    customerId: customer._id,
    assignedTo,
    createdBy: user._id,
    title: data.title,
    description: data.description || '',
    scheduledAt: new Date(data.scheduledAt),
    priority: data.priority || 'medium',
    status: 'pending',
  });

  // Safe, non-blocking notification attempt
  const assignee = await User.findById(assignedTo).select('name email').lean();
  let emailSent = false;
  if (assignee) {
    const mail = await sendFollowUpReminder(assignee, followUp, customer);
    emailSent = mail.sent;
    if (mail.sent) {
      followUp.reminderSent = true;
      await followUp.save();
    }
  }

  await recordActivity({
    actor: user,
    action: 'FOLLOWUP_CREATED',
    entityType: 'followup',
    entityId: followUp._id,
    description: `Scheduled follow-up "${followUp.title}" for ${customer.customerCode}`,
    ipAddress,
  });

  const populated = await FollowUp.findById(followUp._id)
    .populate('customerId', 'customerCode fullName city')
    .populate('assignedTo', 'name email role')
    .lean();

  return { ...populated, emailSent };
}

async function listFollowUps(user, query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const filter = {};

  if (user.role === 'staff') {
    filter.assignedTo = user._id;
  } else if (user.role === 'manager') {
    const teamIds = await getManagedUserIds(user._id);
    filter.assignedTo = { $in: teamIds };
  }

  if (query.status && ['pending', 'completed', 'cancelled'].includes(query.status)) {
    filter.status = query.status;
  }
  if (query.priority && ['low', 'medium', 'high'].includes(query.priority)) {
    filter.priority = query.priority;
  }
  if (query.customerId) {
    assertValidObjectId(query.customerId, 'customer ID');
    filter.customerId = query.customerId;
  }
  if (query.overdue === 'true') {
    filter.status = 'pending';
    filter.scheduledAt = { $lt: new Date() };
  }

  const [items, totalItems] = await Promise.all([
    FollowUp.find(filter)
      .populate('customerId', 'customerCode fullName city email phone')
      .populate('assignedTo', 'name email role')
      .sort({ scheduledAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    FollowUp.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      hasNextPage: page * limit < totalItems,
      hasPrevPage: page > 1,
    },
  };
}

async function updateFollowUp(user, id, data, ipAddress) {
  assertValidObjectId(id, 'follow-up ID');
  const followUp = await FollowUp.findById(id);
  if (!followUp) {
    throw new AppError(404, 'NOT_FOUND', 'Follow-up not found');
  }

  if (user.role === 'staff' && String(followUp.assignedTo) !== String(user._id)) {
    throw new AppError(403, 'FORBIDDEN', 'You can only update your own assigned follow-ups');
  }
  if (user.role === 'manager') {
    const teamIds = (await getManagedUserIds(user._id)).map(String);
    if (!teamIds.includes(String(followUp.assignedTo))) {
      throw new AppError(403, 'FORBIDDEN', 'Follow-up is outside your managed team');
    }
  }

  for (const field of ['title', 'description', 'priority', 'status']) {
    if (data[field] !== undefined) followUp[field] = data[field];
  }
  if (data.scheduledAt !== undefined) {
    followUp.scheduledAt = new Date(data.scheduledAt);
  }
  if (data.status === 'completed' && !followUp.completedAt) {
    followUp.completedAt = new Date();
  }

  await followUp.save();

  await recordActivity({
    actor: user,
    action: 'FOLLOWUP_UPDATED',
    entityType: 'followup',
    entityId: followUp._id,
    description: `Updated follow-up "${followUp.title}" (status: ${followUp.status})`,
    ipAddress,
  });

  return FollowUp.findById(followUp._id)
    .populate('customerId', 'customerCode fullName city')
    .populate('assignedTo', 'name email role')
    .lean();
}

module.exports = { createFollowUp, listFollowUps, updateFollowUp };
