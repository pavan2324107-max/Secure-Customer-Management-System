const Customer = require('../models/Customer');
const CustomerNote = require('../models/CustomerNote');
const { getCustomerById } = require('./customerService');
const { recordActivity } = require('./activityService');

async function addNote(user, customerId, data, ipAddress) {
  const customer = await getCustomerById(user, customerId);
  const note = await CustomerNote.create({
    customerId: customer._id,
    authorId: user._id,
    content: data.content,
    isPinned: Boolean(data.isPinned),
  });

  await Customer.updateOne({ _id: customer._id }, { $inc: { notesCount: 1 } });

  await recordActivity({
    actor: user,
    action: 'NOTE_CREATED',
    entityType: 'note',
    entityId: note._id,
    description: `Added note to customer ${customer.customerCode}`,
    ipAddress,
  });

  return CustomerNote.findById(note._id).populate('authorId', 'name email role').lean();
}

async function listNotes(user, customerId, query) {
  const customer = await getCustomerById(user, customerId);
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  const [items, totalItems] = await Promise.all([
    CustomerNote.find({ customerId: customer._id })
      .populate('authorId', 'name email role')
      .sort({ isPinned: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    CustomerNote.countDocuments({ customerId: customer._id }),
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

module.exports = { addNote, listNotes };
