const mongoose = require('mongoose');

const profilePhotoSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    storagePath: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const customerSchema = new mongoose.Schema(
  {
    customerCode: {
      type: String,
      required: true,
      unique: true,
      match: [/^CUST-\d{5,}$/, 'Invalid customer code format'],
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: 7,
      maxlength: 20,
    },
    company: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    status: {
      type: String,
      required: true,
      enum: ['active', 'inactive', 'archived'],
      default: 'active',
    },
    isArchived: {
      type: Boolean,
      required: true,
      default: false,
    },
    notesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    profilePhoto: {
      type: profilePhotoSchema,
      default: null,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'customers',
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        if (ret.profilePhoto) {
          ret.profilePhoto = {
            originalName: ret.profilePhoto.originalName,
            mimeType: ret.profilePhoto.mimeType,
            sizeBytes: ret.profilePhoto.sizeBytes,
            uploadedAt: ret.profilePhoto.uploadedAt,
          };
        }
        return ret;
      },
    },
  }
);

customerSchema.index({ isArchived: 1, status: 1, city: 1 });
customerSchema.index({ assignedTo: 1, isArchived: 1 });
customerSchema.index({ createdAt: -1 });
customerSchema.index({ fullName: 1 });
customerSchema.index({ phone: 1 });

module.exports = mongoose.model('Customer', customerSchema);
