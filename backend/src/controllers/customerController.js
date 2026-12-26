const asyncHandler = require('../utils/asyncHandler');
const customerService = require('../services/customerService');

const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await customerService.listCustomers(req.user, req.query);
  res.status(200).json({
    success: true,
    message: 'Customers fetched successfully',
    data: items,
    pagination,
  });
});

const create = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(req.user, req.body, req.ip);
  res.status(201).json({
    success: true,
    message: 'Customer created successfully',
    data: customer,
  });
});

const getById = asyncHandler(async (req, res) => {
  const customer = await customerService.getCustomerById(req.user, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Customer fetched successfully',
    data: customer,
  });
});

const update = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(req.user, req.params.id, req.body, req.ip);
  res.status(200).json({
    success: true,
    message: 'Customer updated successfully',
    data: customer,
  });
});

const remove = asyncHandler(async (req, res) => {
  const permanent = req.query.permanent === 'true';
  const result = await customerService.deleteOrArchiveCustomer(
    req.user,
    req.params.id,
    permanent,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: permanent ? 'Customer permanently deleted' : 'Customer archived successfully',
    data: result,
  });
});

module.exports = { list, create, getById, update, remove };
