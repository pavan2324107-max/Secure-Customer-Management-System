const mongoose = require('mongoose');

const customerNoteSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'customernotes',
  }
);

customerNoteSchema.index({ customerId: 1, isPinned: -1, createdAt: -1 });

module.exports = mongoose.model('CustomerNote', customerNoteSchema);
