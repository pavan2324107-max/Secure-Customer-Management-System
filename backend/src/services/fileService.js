const fs = require('node:fs');
const path = require('node:path');
const AppError = require('../utils/AppError');
const { detectImageMime } = require('../utils/fileSignature');
const { getCustomerById } = require('./customerService');
const { recordActivity } = require('./activityService');

async function saveCustomerPhoto(user, customerId, file, ipAddress) {
  if (!file) {
    throw new AppError(400, 'INVALID_FILE', 'Please attach an image file under field "photo"');
  }

  // Magic-byte verification (BDF Module 6 Buffer security)
  const detectedMime = await detectImageMime(file.path);
  if (!detectedMime) {
    await fs.promises.unlink(file.path).catch(() => {});
    throw new AppError(400, 'INVALID_FILE', 'File content does not match a valid JPEG, PNG, or WebP image');
  }

  let customer;
  try {
    customer = await getCustomerById(user, customerId, { includePhotoPath: true });
  } catch (err) {
    await fs.promises.unlink(file.path).catch(() => {});
    throw err;
  }

  // Clean up previous photo file safely
  if (customer.profilePhoto?.storagePath && customer.profilePhoto.storagePath !== file.path) {
    await fs.promises.unlink(customer.profilePhoto.storagePath).catch(() => {});
  }

  customer.profilePhoto = {
    filename: file.filename,
    originalName: path.basename(file.originalname).slice(0, 120),
    mimeType: detectedMime,
    sizeBytes: file.size,
    storagePath: file.path,
    uploadedAt: new Date(),
  };

  await customer.save();

  await recordActivity({
    actor: user,
    action: 'CUSTOMER_PHOTO_UPLOADED',
    entityType: 'customer',
    entityId: customer._id,
    description: `Uploaded profile photo for ${customer.customerCode}`,
    ipAddress,
  });

  return customer.toJSON();
}

async function getCustomerPhotoFile(user, customerId) {
  const customer = await getCustomerById(user, customerId, { includePhotoPath: true });
  if (!customer.profilePhoto?.storagePath) {
    throw new AppError(404, 'NOT_FOUND', 'Customer does not have a profile photo');
  }
  try {
    await fs.promises.access(customer.profilePhoto.storagePath, fs.constants.R_OK);
  } catch {
    throw new AppError(404, 'NOT_FOUND', 'Profile photo file not found on server');
  }
  return customer.profilePhoto;
}

module.exports = { saveCustomerPhoto, getCustomerPhotoFile };
