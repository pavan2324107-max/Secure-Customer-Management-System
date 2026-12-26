const Customer = require('../models/Customer');
const FollowUp = require('../models/FollowUp');
const User = require('../models/User');
const { getManagedUserIds } = require('../middleware/authorize');

async function getSummaryReport() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const now = new Date();

  const [
    totalCustomers,
    activeCustomers,
    inactiveCustomers,
    archivedCustomers,
    addedLast30Days,
    totalFollowUps,
    pendingFollowUps,
    completedFollowUps,
    cancelledFollowUps,
    overdueFollowUps,
    recentCustomers,
  ] = await Promise.all([
    Customer.countDocuments(),
    Customer.countDocuments({ status: 'active', isArchived: false }),
    Customer.countDocuments({ status: 'inactive', isArchived: false }),
    Customer.countDocuments({ isArchived: true }),
    Customer.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    FollowUp.countDocuments(),
    FollowUp.countDocuments({ status: 'pending' }),
    FollowUp.countDocuments({ status: 'completed' }),
    FollowUp.countDocuments({ status: 'cancelled' }),
    FollowUp.countDocuments({ status: 'pending', scheduledAt: { $lt: now } }),
    Customer.find({ isArchived: false })
      .select('customerCode fullName email city status createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    customers: {
      total: totalCustomers,
      active: activeCustomers,
      inactive: inactiveCustomers,
      archived: archivedCustomers,
      addedLast30Days,
    },
    followUps: {
      total: totalFollowUps,
      pending: pendingFollowUps,
      completed: completedFollowUps,
      cancelled: cancelledFollowUps,
      overdue: overdueFollowUps,
    },
    recentCustomers,
  };
}

async function getCustomerAnalytics(monthsParam = 6) {
  const months = Math.min(24, Math.max(1, Number(monthsParam) || 6));
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - (months - 1), 1);
  startDate.setHours(0, 0, 0, 0);

  const [byCity, byStatus, monthlyGrowth] = await Promise.all([
    Customer.aggregate([
      { $match: { isArchived: false } },
      { $group: { _id: '$city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { _id: 0, city: '$_id', count: 1 } },
    ]),
    Customer.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Customer.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', count: 1 } },
    ]),
  ]);

  return { byCity, byStatus, monthlyGrowth };
}

async function getStaffPerformance(requester, roleFilter = '') {
  const userFilter = {};
  if (requester.role === 'manager') {
    const teamIds = await getManagedUserIds(requester._id);
    userFilter._id = { $in: teamIds };
  }
  if (roleFilter && ['admin', 'manager', 'staff'].includes(roleFilter)) {
    userFilter.role = roleFilter;
  }

  const users = await User.find(userFilter)
    .select('name email role isActive approvalStatus lastLoginAt managerId')
    .populate('managerId', 'name')
    .sort({ role: 1, name: 1 })
    .lean();

  const userIds = users.map((u) => u._id);

  const [createdStats, assignedStats] = await Promise.all([
    Customer.aggregate([
      { $match: { createdBy: { $in: userIds } } },
      {
        $group: {
          _id: '$createdBy',
          totalAdded: { $sum: 1 },
          activeCount: {
            $sum: { $cond: [{ $and: [{ $eq: ['$status', 'active'] }, { $eq: ['$isArchived', false] }] }, 1, 0] },
          },
          inactiveCount: {
            $sum: { $cond: [{ $and: [{ $eq: ['$status', 'inactive'] }, { $eq: ['$isArchived', false] }] }, 1, 0] },
          },
          archivedCount: {
            $sum: { $cond: [{ $eq: ['$isArchived', true] }, 1, 0] },
          },
          lastAddedAt: { $max: '$createdAt' },
        },
      },
    ]),
    Customer.aggregate([
      { $match: { assignedTo: { $in: userIds }, isArchived: false } },
      { $group: { _id: '$assignedTo', assignedCount: { $sum: 1 } } },
    ]),
  ]);

  const createdMap = new Map(createdStats.map((s) => [String(s._id), s]));
  const assignedMap = new Map(assignedStats.map((s) => [String(s._id), s.assignedCount]));

  const members = users
    .map((u) => {
      const c = createdMap.get(String(u._id)) || {};
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        managerName: u.managerId?.name || null,
        lastLoginAt: u.lastLoginAt || null,
        customersAdded: c.totalAdded || 0,
        activeCount: c.activeCount || 0,
        inactiveCount: c.inactiveCount || 0,
        archivedCount: c.archivedCount || 0,
        assignedCount: assignedMap.get(String(u._id)) || 0,
        lastAddedAt: c.lastAddedAt || null,
      };
    })
    .sort((a, b) => b.customersAdded - a.customersAdded || a.name.localeCompare(b.name));

  const totalCustomersAdded = members.reduce((sum, m) => sum + m.customersAdded, 0);
  const topContributor = members.length > 0 && members[0].customersAdded > 0 ? members[0] : null;

  return {
    summary: {
      totalMembers: members.length,
      totalCustomersAdded,
      topContributor: topContributor
        ? { name: topContributor.name, count: topContributor.customersAdded }
        : null,
    },
    members,
  };
}

module.exports = { getSummaryReport, getCustomerAnalytics, getStaffPerformance };
