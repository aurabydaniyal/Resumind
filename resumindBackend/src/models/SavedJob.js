const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const SavedJobFirebaseModel = require('./firebase/SavedJobFirebaseModel');

const savedJobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true
    },
    state: {
      type: String,
      enum: ['saved', 'dismissed'],
      default: 'saved'
    },
    tags: [{ type: String, trim: true }],
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    matchResult: { type: mongoose.Schema.Types.Mixed, default: null },
    savedAt: { type: Date, default: () => new Date() }
  },
  { timestamps: true }
);

savedJobSchema.index({ userId: 1, jobId: 1 }, { unique: true });

const MongoSavedJob = mongoose.model('SavedJob', savedJobSchema);
module.exports = createDualModel({
  mongoModel: MongoSavedJob,
  firebaseModel: SavedJobFirebaseModel,
  objectIdFields: ['userId', 'jobId'],
  dateFields: ['savedAt', 'createdAt', 'updatedAt']
});
