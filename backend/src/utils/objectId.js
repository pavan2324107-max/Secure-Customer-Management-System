const mongoose = require('mongoose');
const AppError = require('./AppError');

function assertValidObjectId(id, label = 'ID') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', `Invalid ${label}`);
  }
}

module.exports = { assertValidObjectId };
