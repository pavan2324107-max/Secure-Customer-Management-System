const fs = require('node:fs');
const path = require('node:path');
const { Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const Customer = require('../models/Customer');
const ImportLog = require('../models/ImportLog');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const generateCustomerCode = require('../utils/generateCustomerId');
const { assertValidObjectId } = require('../utils/objectId');
const { getManagedUserIds } = require('../middleware/authorize');
const { CsvParseTransform, CustomerCsvExportTransform } = require('../utils/csvStream');
const { buildCustomerFilter } = require('./customerService');
const { recordActivity } = require('./activityService');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function resolveImportAssignee(user, requestedAssigneeId) {
  if (!requestedAssigneeId) return user._id;
  assertValidObjectId(requestedAssigneeId, 'assignee ID');

  const target = await User.findById(requestedAssigneeId).select('_id isActive').lean();
  if (!target || !target.isActive) {
    throw new AppError(400, 'INVALID_ASSIGNEE', 'Selected assignee account does not exist or is inactive');
  }
  if (user.role === 'manager') {
    const teamIds = (await getManagedUserIds(user._id)).map(String);
    if (!teamIds.includes(String(target._id))) {
      throw new AppError(403, 'FORBIDDEN', 'Managers can only assign imported customers within their team');
    }
  }
  return target._id;
}

async function importCustomersCsv(user, file, ipAddress, requestedAssigneeId = '') {
  if (!file) {
    throw new AppError(400, 'INVALID_FILE', 'Please attach a .csv file under field "file"');
  }

  let assigneeId;
  try {
    assigneeId = await resolveImportAssignee(user, requestedAssigneeId);
  } catch (err) {
    await fs.promises.unlink(file.path).catch(() => {});
    throw err;
  }

  const startTime = Date.now();
  let totalRows = 0;
  let successCount = 0;
  let duplicateCount = 0;
  let failedCount = 0;
  const errors = [];

  try {
    const readStream = fs.createReadStream(file.path, { encoding: 'utf8' });
    const parser = new CsvParseTransform();

    // Writable object-mode consumer persisting validated rows
    const writer = new Writable({
      objectMode: true,
      async write(item, _enc, callback) {
        totalRows += 1;
        const { rowNumber, data } = item;
        const fullName = (data.fullName || data.name || '').trim();
        const email = (data.email || '').trim().toLowerCase();
        const phone = (data.phone || '').trim();
        const city = (data.city || '').trim();
        const company = (data.company || '').trim();
        const address = (data.address || '').trim();
        const status = ['active', 'inactive'].includes((data.status || '').toLowerCase())
          ? data.status.toLowerCase()
          : 'active';

        if (!fullName || fullName.length < 2) {
          failedCount += 1;
          if (errors.length < 200) errors.push({ rowNumber, field: 'fullName', reason: 'Full name is required' });
          return callback();
        }
        if (!email || !EMAIL_RE.test(email)) {
          failedCount += 1;
          if (errors.length < 200) errors.push({ rowNumber, field: 'email', reason: 'Invalid email format' });
          return callback();
        }
        if (!phone || phone.length < 7) {
          failedCount += 1;
          if (errors.length < 200) errors.push({ rowNumber, field: 'phone', reason: 'Phone number is required' });
          return callback();
        }
        if (!city || city.length < 2) {
          failedCount += 1;
          if (errors.length < 200) errors.push({ rowNumber, field: 'city', reason: 'City is required' });
          return callback();
        }

        try {
          const exists = await Customer.exists({ email });
          if (exists) {
            duplicateCount += 1;
            if (errors.length < 200) {
              errors.push({ rowNumber, field: 'email', reason: 'Duplicate email skipped' });
            }
            return callback();
          }

          const customerCode = await generateCustomerCode();
          await Customer.create({
            customerCode,
            fullName,
            email,
            phone,
            company,
            city,
            address,
            status,
            isArchived: false,
            assignedTo: assigneeId,
            createdBy: user._id,
          });
          successCount += 1;
        } catch (err) {
          failedCount += 1;
          if (errors.length < 200) {
            errors.push({ rowNumber, field: 'row', reason: err.code === 11000 ? 'Duplicate record' : err.message });
          }
        }
        return callback();
      },
    });

    await pipeline(readStream, parser, writer);

    const status =
      totalRows === 0 || (successCount === 0 && failedCount > 0)
        ? 'failed'
        : failedCount > 0 || duplicateCount > 0
          ? 'partial'
          : 'completed';

    const log = await ImportLog.create({
      uploadedBy: user._id,
      originalFilename: path.basename(file.originalname).slice(0, 120),
      fileSizeBytes: file.size,
      totalRows,
      successCount,
      duplicateCount,
      failedCount,
      duplicateStrategy: 'skip',
      status,
      errors,
      durationMs: Date.now() - startTime,
    });

    await recordActivity({
      actor: user,
      action: 'CUSTOMERS_IMPORTED',
      entityType: 'import',
      entityId: log._id,
      description: `Imported CSV: ${successCount} added, ${duplicateCount} duplicates, ${failedCount} failed`,
      metadata: { totalRows, successCount, duplicateCount, failedCount },
      ipAddress,
    });

    return {
      importLogId: log._id,
      totalRows,
      successCount,
      duplicateCount,
      failedCount,
      status,
      errors,
    };
  } finally {
    // Always delete temp CSV file (BDF Module 6 & security rule)
    await fs.promises.unlink(file.path).catch(() => {});
  }
}

async function streamCustomersCsvExport(user, query, res, ipAddress) {
  const filter = await buildCustomerFilter(user, query);
  const cursor = Customer.find(filter)
    .select('customerCode fullName email phone company city address status createdAt')
    .sort({ createdAt: -1 })
    .lean()
    .cursor();

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="customers-export.csv"');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const transform = new CustomerCsvExportTransform();
  await pipeline(cursor, transform, res);

  await recordActivity({
    actor: user,
    action: 'CUSTOMERS_EXPORTED',
    entityType: 'customer',
    description: 'Exported customers to CSV stream',
    ipAddress,
  });
}

async function listImportLogs(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const [items, totalItems] = await Promise.all([
    ImportLog.find()
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ImportLog.countDocuments(),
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

module.exports = { importCustomersCsv, streamCustomersCsvExport, listImportLogs };
