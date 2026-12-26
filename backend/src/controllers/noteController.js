const asyncHandler = require('../utils/asyncHandler');
const noteService = require('../services/noteService');

const create = asyncHandler(async (req, res) => {
  const note = await noteService.addNote(req.user, req.params.id, req.body, req.ip);
  res.status(201).json({
    success: true,
    message: 'Note added successfully',
    data: note,
  });
});

const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await noteService.listNotes(req.user, req.params.id, req.query);
  res.status(200).json({
    success: true,
    message: 'Notes fetched successfully',
    data: items,
    pagination,
  });
});

module.exports = { create, list };
