const fs = require('node:fs');
const asyncHandler = require('../utils/asyncHandler');
const fileService = require('../services/fileService');
const importExportService = require('../services/importExportService');

const uploadPhoto = asyncHandler(async (req, res) => {
  const customer = await fileService.saveCustomerPhoto(req.user, req.params.id, req.file, req.ip);
  res.status(200).json({
    success: true,
    message: 'Profile picture uploaded successfully',
    data: { profilePhoto: customer.profilePhoto },
  });
});

const getPhoto = asyncHandler(async (req, res) => {
  const photo = await fileService.getCustomerPhotoFile(req.user, req.params.id);
  res.setHeader('Content-Type', photo.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  fs.createReadStream(photo.storagePath).pipe(res);
});

const importCsv = asyncHandler(async (req, res) => {
  const assignedTo = req.body?.assignedTo ? String(req.body.assignedTo).trim() : '';
  const summary = await importExportService.importCustomersCsv(req.user, req.file, req.ip, assignedTo);
  res.status(200).json({
    success: true,
    message: 'CSV import processed',
    data: summary,
  });
});

const exportCsv = asyncHandler(async (req, res) => {
  await importExportService.streamCustomersCsvExport(req.user, req.query, res, req.ip);
});

const getImportLogs = asyncHandler(async (req, res) => {
  const { items, pagination } = await importExportService.listImportLogs(req.query);
  res.status(200).json({
    success: true,
    message: 'Import logs fetched successfully',
    data: items,
    pagination,
  });
});

module.exports = { uploadPhoto, getPhoto, importCsv, exportCsv, getImportLogs };
