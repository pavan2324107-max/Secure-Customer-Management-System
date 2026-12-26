const Setting = require('../models/Setting');
const { recordActivity } = require('./activityService');

const DEFAULTS = {
  organizationName: 'Secure Customer Management System',
  defaultPageSize: 10,
  followUpReminderDays: 2,
};

async function getSettings() {
  const docs = await Setting.find().lean();
  const result = { ...DEFAULTS };
  for (const doc of docs) {
    result[doc.key] = doc.value;
  }
  return result;
}

async function updateSettings(admin, payload, ipAddress) {
  const allowedKeys = Object.keys(DEFAULTS);
  const updatedKeys = [];

  for (const key of allowedKeys) {
    if (payload[key] !== undefined) {
      await Setting.findOneAndUpdate(
        { key },
        { value: payload[key], updatedBy: admin._id },
        { upsert: true, returnDocument: 'after' }
      );
      updatedKeys.push(key);
    }
  }

  await recordActivity({
    actor: admin,
    action: 'SETTINGS_UPDATED',
    entityType: 'setting',
    description: `Updated system settings: ${updatedKeys.join(', ') || 'none'}`,
    metadata: { updatedKeys },
    ipAddress,
  });

  return getSettings();
}

module.exports = { getSettings, updateSettings };
