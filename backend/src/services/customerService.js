const fs = require('node:fs');
const Customer = require('../models/Customer');
const CustomerNote = require('../models/CustomerNote');
const FollowUp = require('../models/FollowUp');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');
const generateCustomerCode = require('../utils/generateCustomerId');
const { assertValidObjectId } = require('../utils/objectId');
const { buildCustomerScopeFilter, canAccessCustomer } = require('../middleware/authorize');
const { recordActivity } = require('./activityService');

async function buildCustomerFilter(user, query) {
  const scopeFilter = await buildCustomerScopeFilter(user);
  const conditions = [];
  if (Object.keys(scopeFilter).length > 0) conditions.push(scopeFilter);

  if (query.status === 'archived') {
    conditions.push({ status: 'archived' });
  } else if (query.status === 'active' || query.status === 'inactive') {
    conditions.push({ status: query.status, isArchived: false });
  } else {
    conditions.push({ isArchived: false });
  }

  if (query.city) {
    conditions.push({ city: new RegExp(escapeRegex(query.city), 'i') });
  }

  if (query.assignedTo && (user.role === 'admin' || user.role === 'manager')) {
    conditions.push({ assignedTo: query.assignedTo });
  }

  if (query.createdBy && (user.role === 'admin' || user.role === 'manager')) {
    conditions.push({ createdBy: query.createdBy });
  }

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    conditions.push({
      $or: [{ fullName: rx }, { email: rx }, { phone: rx }, { customerCode: rx }, { company: rx }],
    });
  }

  return conditions.length > 0 ? { $and: conditions } : {};
}

async function listCustomers(user, query) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const sortField = ['createdAt', 'fullName', 'city', 'status'].includes(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortDir = query.order === 'asc' ? 1 : -1;

  const filter = await buildCustomerFilter(user, query);

  const [items, totalItems] = await Promise.all([
    Customer.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role')
      .sort({ [sortField]: sortDir })
      .skip((page - 1) * limit)
      .limit(limit),
    Customer.countDocuments(filter),
  ]);

  return {
    items: items.map((c) => c.toJSON()),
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

async function createCustomer(user, data, ipAddress) {
  const existing = await Customer.findOne({ email: data.email.toLowerCase() }).lean();
  if (existing) {
    throw new AppError(409, 'DUPLICATE_RECORD', 'A customer with this email already exists');
  }

  const customerCode = await generateCustomerCode();
  // Staff always own the customers they create
  const assignedTo =
    user.role === 'staff' ? user._id : data.assignedTo || user._id;

  const customer = await Customer.create({
    customerCode,
    fullName: data.fullName,
    email: data.email.toLowerCase(),
    phone: data.phone,
    company: data.company || '',
    city: data.city,
    address: data.address || '',
    status: data.status || 'active',
    isArchived: false,
    assignedTo,
    createdBy: user._id,
  });

  await recordActivity({
    actor: user,
    action: 'CUSTOMER_CREATED',
    entityType: 'customer',
    entityId: customer._id,
    description: `Created customer ${customer.customerCode} (${customer.fullName})`,
    ipAddress,
  });

  return customer.toJSON();
}

async function getCustomerById(user, id, { includePhotoPath = false } = {}) {
  assertValidObjectId(id, 'customer ID');
  const customer = await Customer.findById(id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');
  if (!customer) {
    throw new AppError(404, 'NOT_FOUND', 'Customer not found');
  }
  const allowed = await canAccessCustomer(user, customer);
  if (!allowed) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to view this customer');
  }
  return includePhotoPath ? customer : customer.toJSON();
}

async function updateCustomer(user, id, data, ipAddress) {
  assertValidObjectId(id, 'customer ID');
  const customer = await Customer.findById(id);
  if (!customer) {
    throw new AppError(404, 'NOT_FOUND', 'Customer not found');
  }
  const allowed = await canAccessCustomer(user, customer);
  if (!allowed) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to update this customer');
  }

  const changedFields = [];
  for (const field of ['fullName', 'email', 'phone', 'company', 'city', 'address', 'status']) {
    if (data[field] !== undefined && data[field] !== customer[field]) {
      customer[field] = data[field];
      changedFields.push(field);
    }
  }
  if (data.status === 'archived') {
    customer.isArchived = true;
    customer.archivedAt = new Date();
    customer.archivedBy = user._id;
  } else if (data.status === 'active' || data.status === 'inactive') {
    customer.isArchived = false;
  }
  if (data.assignedTo !== undefined && (user.role === 'admin' || user.role === 'manager')) {
    customer.assignedTo = data.assignedTo || null;
    changedFields.push('assignedTo');
  }

  await customer.save();

  await recordActivity({
    actor: user,
    action: 'CUSTOMER_UPDATED',
    entityType: 'customer',
    entityId: customer._id,
    description: `Updated customer ${customer.customerCode}`,
    metadata: { changedFields },
    ipAddress,
  });

  return customer.toJSON();
}

async function deleteOrArchiveCustomer(user, id, permanent, ipAddress) {
  assertValidObjectId(id, 'customer ID');
  const customer = await Customer.findById(id);
  if (!customer) {
    throw new AppError(404, 'NOT_FOUND', 'Customer not found');
  }
  const allowed = await canAccessCustomer(user, customer);
  if (!allowed) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to remove this customer');
  }

  if (permanent) {
    if (user.role !== 'admin') {
      throw new AppError(403, 'FORBIDDEN', 'Only admins can permanently delete customers');
    }
    if (customer.profilePhoto?.storagePath) {
      await fs.promises.unlink(customer.profilePhoto.storagePath).catch(() => {});
    }
    await Promise.all([
      CustomerNote.deleteMany({ customerId: customer._id }),
      FollowUp.deleteMany({ customerId: customer._id }),
      Customer.deleteOne({ _id: customer._id }),
    ]);

    await recordActivity({
      actor: user,
      action: 'CUSTOMER_DELETED',
      entityType: 'customer',
      entityId: customer._id,
      description: `Permanently deleted customer ${customer.customerCode} (${customer.fullName})`,
      ipAddress,
    });
    return { _id: customer._id, deleted: true };
  }

  customer.status = 'archived';
  customer.isArchived = true;
  customer.archivedAt = new Date();
  customer.archivedBy = user._id;
  await customer.save();

  await recordActivity({
    actor: user,
    action: 'CUSTOMER_ARCHIVED',
    entityType: 'customer',
    entityId: customer._id,
    description: `Archived customer ${customer.customerCode} (${customer.fullName})`,
    ipAddress,
  });

  return customer.toJSON();
}

module.exports = {
  buildCustomerFilter,
  listCustomers,
  createCustomer,
  getCustomerById,
  updateCustomer,
  deleteOrArchiveCustomer,
};
