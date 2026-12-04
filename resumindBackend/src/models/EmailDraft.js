const mongoose = require('mongoose');

const emailDraftSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter', default: null },
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', default: null },
    emailType: {
      type: String,
      enum: [
        'application',
        'recruiter_intro',
        'follow_up',
        'interview_thank_you',
        'networking',
        'status_inquiry'
      ],
      default: 'application'
    },
    recipientName: { type: String, trim: true, maxlength: 120, default: '' },
    recipientEmail: { type: String, trim: true, maxlength: 160, default: '' },
    subject: { type: String, required: true, trim: true, maxlength: 240 },
    body: { type: String, required: true, trim: true, maxlength: 8000 },
    attachmentType: {
      type: String,
      enum: ['none', 'resume', 'coverLetter'],
      default: 'none'
    },
    attachmentLabel: { type: String, trim: true, maxlength: 160, default: '' },
    status: {
      type: String,
      enum: ['draft', 'sent', 'failed'],
      default: 'draft'
    }
  },
  { timestamps: true }
);

emailDraftSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('EmailDraft', emailDraftSchema);
