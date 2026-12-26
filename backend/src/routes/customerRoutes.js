const express = require('express');
const customerController = require('../controllers/customerController');
const noteController = require('../controllers/noteController');
const followUpController = require('../controllers/followUpController');
const importExportController = require('../controllers/importExportController');
const requireAuth = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { photoUpload, csvUpload } = require('../config/multer');
const {
  createCustomerSchema,
  updateCustomerSchema,
  listCustomerQuerySchema,
  createNoteSchema,
  createFollowUpSchema,
} = require('../validators/crmValidator');

const router = express.Router();

router.use(requireAuth);

// CRITICAL: Static routes MUST be mounted before /:id to avoid Express shadowing
router.get('/export', requireRole('admin', 'manager'), importExportController.exportCsv);
router.post(
  '/import',
  requireRole('admin', 'manager'),
  csvUpload.single('file'),
  importExportController.importCsv
);
router.get('/import-logs', requireRole('admin', 'manager'), importExportController.getImportLogs);

// Customer CRUD
router.get('/', validate(listCustomerQuerySchema), customerController.list);
router.post('/', validate(createCustomerSchema), customerController.create);
router.get('/:id', customerController.getById);
router.put('/:id', validate(updateCustomerSchema), customerController.update);
router.delete('/:id', requireRole('admin', 'manager'), customerController.remove);

// Profile pictures
router.post('/:id/photo', photoUpload.single('photo'), importExportController.uploadPhoto);
router.get('/:id/photo', importExportController.getPhoto);

// Customer notes
router.post('/:id/notes', validate(createNoteSchema), noteController.create);
router.get('/:id/notes', noteController.list);

// Customer follow-ups
router.post('/:id/follow-ups', validate(createFollowUpSchema), followUpController.createForCustomer);

module.exports = router;
