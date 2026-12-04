const mongoose = require('mongoose');

const recruiterSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, trim: true, maxlength: 120, default: 'Recruiter' },
    email: { type: String, trim: true, maxlength: 160, default: '' },
    profileUrl: { type: String, trim: true, maxlength: 300, default: '' },
    website: { type: String, trim: true, maxlength: 300, default: '' },
    source: { type: String, trim: true, maxlength: 120, default: 'Manual Entry' },
    verificationStatus: {
      type: String,
      enum: ['verified', 'unverified'],
      default: 'unverified'
    },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    relatedJobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', default: null },
    relatedApplicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', default: null }
  },
  { timestamps: true }
);

recruiterSchema.index({ userId: 1, company: 1 });

module.exports = mongoose.model('Recruiter', recruiterSchema);
