const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const ResumeVersionFirebaseModel = require('./firebase/ResumeVersionFirebaseModel');

const resumeVersionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    sourceResumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: false
    },
    title: {
      type: String,
      trim: true,
      maxlength: 160,
      default: 'Tailored Resume Version'
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    companyName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    tailoredData: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    changeSummary: [{ type: String, trim: true }],
    validationWarnings: [{ type: String, trim: true }],
    matchScoreEstimate: { type: Number, min: 0, max: 100, default: null },
    modelVersion: { type: String, trim: true, default: '' },
    promptVersion: { type: String, trim: true, default: 'v2.0' },
    approvalStatus: {
      type: String,
      enum: ['draft', 'approved', 'archived'],
      default: 'draft'
    }
  },
  {
    timestamps: true
  }
);

resumeVersionSchema.index({ userId: 1, createdAt: -1 });

const MongoResumeVersion = mongoose.model('ResumeVersion', resumeVersionSchema);
module.exports = createDualModel({
  mongoModel: MongoResumeVersion,
  firebaseModel: ResumeVersionFirebaseModel,
  objectIdFields: ['userId', 'sourceResumeId', 'jobId'],
  dateFields: ['createdAt', 'updatedAt']
});
