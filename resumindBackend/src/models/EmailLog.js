const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    draftId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmailDraft', default: null },
    recipient: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    providerMessageId: { type: String, default: null },
    deliveryStatus: {
      type: String,
      enum: ['sent', 'failed'],
      required: true
    },
    error: { type: String, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmailLog', emailLogSchema);
