const mongoose = require('mongoose');

const importErrorSchema = new mongoose.Schema(
  {
    rowNumber: { type: Number, required: true },
    field: { type: String, required: true },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const importLogSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 0,
    },
    totalRows: { type: Number, default: 0, min: 0 },
    successCount: { type: Number, default: 0, min: 0 },
    duplicateCount: { type: Number, default: 0, min: 0 },
    failedCount: { type: Number, default: 0, min: 0 },
    duplicateStrategy: {
      type: String,
      enum: ['skip', 'report'],
      default: 'skip',
    },
    status: {
      type: String,
      enum: ['completed', 'partial', 'failed'],
      default: 'completed',
    },
    errors: {
      type: [importErrorSchema],
      default: [],
    },
    durationMs: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'importlogs',
    suppressReservedKeysWarning: true,
  }
);

importLogSchema.index({ uploadedBy: 1, createdAt: -1 });
importLogSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('ImportLog', importLogSchema);
