const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const env = require('./env');
const AppError = require('../utils/AppError');

const PHOTO_DIR = path.join(env.uploadsDir, 'customers');
const TEMP_DIR = path.join(env.uploadsDir, 'temp');

fs.mkdirSync(PHOTO_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });

const ALLOWED_IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const photoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PHOTO_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: env.maxPhotoSizeBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_IMAGE_EXT.has(ext) || !ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      return cb(new AppError(400, 'INVALID_FILE', 'Only .jpg, .jpeg, .png, and .webp images are allowed'));
    }
    return cb(null, true);
  },
});

const csvUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, TEMP_DIR),
    filename: (_req, _file, cb) => cb(null, `${crypto.randomUUID()}.csv`),
  }),
  limits: { fileSize: env.maxCsvSizeBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const okMime = ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain'].includes(
      file.mimetype
    );
    if (ext !== '.csv' || !okMime) {
      return cb(new AppError(400, 'INVALID_FILE', 'Only valid .csv files are allowed'));
    }
    return cb(null, true);
  },
});

module.exports = { photoUpload, csvUpload, PHOTO_DIR, TEMP_DIR };
