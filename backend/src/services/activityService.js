const ActivityLog = require('../models/ActivityLog');
const { redact } = require('../utils/logger');

async function recordActivity({
  actor = null,
  actorEmail = '',
  action,
  entityType,
  entityId = null,
  description,
  metadata = {},
  ipAddress = '',
}) {
  try {
    await ActivityLog.create({
      actorId: actor?._id || null,
      actorEmail: actor?.email || actorEmail || '',
      actorRole: actor?.role || 'anonymous',
      action,
      entityType,
      entityId,
      description: String(description).slice(0, 500),
      metadata: redact(metadata),
      ipAddress: ipAddress || '',
    });
  } catch (err) {
    // Audit logging failures should never break primary user flows
    console.warn('[AUDIT] Failed to record activity log:', err.message);
  }
}

async function listActivityLogs(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
  const filter = {};

  if (query.action) filter.action = query.action;
  if (query.entityType) filter.entityType = query.entityType;
  if (query.actorId) filter.actorId = query.actorId;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from && !Number.isNaN(Date.parse(query.from))) filter.createdAt.$gte = new Date(query.from);
    if (query.to && !Number.isNaN(Date.parse(query.to))) filter.createdAt.$lte = new Date(query.to);
  }

  const [items, totalItems] = await Promise.all([
    ActivityLog.find(filter)
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ActivityLog.countDocuments(filter),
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

module.exports = { recordActivity, listActivityLogs };
