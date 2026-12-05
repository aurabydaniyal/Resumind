const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const JobFirebaseModel = require('./firebase/JobFirebaseModel');

const jobSchema = new mongoose.Schema(
  {
    provider: { type: String, required: true, trim: true, index: true },
    sourceJobId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, default: null },
    country: { type: String, default: null },
    isRemote: { type: Boolean, default: null },
    workplaceType: {
      type: String,
      enum: ['remote', 'hybrid', 'onsite', 'unknown'],
      default: 'unknown'
    },
    employmentType: { type: String, default: null },
    seniority: { type: String, default: null },
    descriptionText: { type: String, default: null },
    requiredSkills: [{ type: String, trim: true }],
    preferredSkills: [{ type: String, trim: true }],
    salaryMin: { type: Number, default: null },
    salaryMax: { type: Number, default: null },
    salaryCurrency: { type: String, default: null },
    salaryInterval: { type: String, default: null },
    applicationUrl: { type: String, required: true, trim: true },
    sourceListingUrl: { type: String, required: true, trim: true },
    postedAt: { type: String, default: null },
    retrievedAt: { type: String, required: true },
    lastVerifiedAt: { type: String, default: null },
    attributionText: { type: String, required: true },
    rawDataHash: { type: String, required: true },
    importedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

jobSchema.index({ provider: 1, sourceJobId: 1 }, { unique: true });
jobSchema.index({ title: 'text', company: 'text', descriptionText: 'text' });

const MongoJob = mongoose.model('Job', jobSchema);
module.exports = createDualModel({
  mongoModel: MongoJob,
  firebaseModel: JobFirebaseModel,
  objectIdFields: ['importedByUserId'],
  dateFields: ['createdAt', 'updatedAt']
});
