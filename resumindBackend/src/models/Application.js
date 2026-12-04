const mongoose = require('mongoose');

const timelineEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    date: { type: Date, default: () => new Date() }
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    jobTitle: { type: String, required: true, trim: true, maxlength: 150 },
    jobUrl: { type: String, trim: true, maxlength: 400, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    salaryNote: { type: String, trim: true, maxlength: 100, default: '' },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', default: null },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', default: null },
    resumeVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResumeVersion', default: null },
    coverLetterId: { type: mongoose.Schema.Types.ObjectId, ref: 'CoverLetter', default: null },
    recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter', default: null },
    status: {
      type: String,
      enum: [
        'saved',
        'preparing',
        'applied',
        'assessment',
        'interview',
        'offer',
        'rejected',
        'withdrawn',
        'archived',
        'custom'
      ],
      default: 'saved'
    },
    customStatusLabel: { type: String, trim: true, maxlength: 60, default: '' },
    appliedAt: { type: Date, default: null },
    followUpAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 4000, default: '' },
    timeline: {
      type: [timelineEventSchema],
      default: () => [{ status: 'saved', note: 'Opportunity added to tracker', date: new Date() }]
    }
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('Application', applicationSchema);
