const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const JobSearchFirebaseModel = require('./firebase/JobSearchFirebaseModel');

const jobSearchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    searchFilters: { type: mongoose.Schema.Types.Mixed, default: {} },
    providerStatuses: [{ type: mongoose.Schema.Types.Mixed }],
    resultCount: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const MongoJobSearch = mongoose.model('JobSearch', jobSearchSchema);
module.exports = createDualModel({
  mongoModel: MongoJobSearch,
  firebaseModel: JobSearchFirebaseModel,
  objectIdFields: ['userId'],
  dateFields: ['createdAt', 'updatedAt']
});
