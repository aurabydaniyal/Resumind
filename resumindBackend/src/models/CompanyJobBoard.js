const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const CompanyJobBoardFirebaseModel = require('./firebase/CompanyJobBoardFirebaseModel');

const companyJobBoardSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    provider: {
      type: String,
      required: true,
      enum: ['greenhouse', 'lever', 'ashby']
    },
    boardIdentifier: { type: String, required: true, trim: true },
    careersPageUrl: { type: String, trim: true, default: '' },
    region: { type: String, trim: true, default: 'Global' },
    enabled: { type: Boolean, default: true },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'invalid'],
      default: 'verified'
    },
    submittedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    lastCheckedAt: { type: Date, default: null },
    lastSuccessfulSyncAt: { type: Date, default: null }
  },
  { timestamps: true }
);

companyJobBoardSchema.index({ provider: 1, boardIdentifier: 1 }, { unique: true });

const MongoCompanyJobBoard = mongoose.model('CompanyJobBoard', companyJobBoardSchema);
module.exports = createDualModel({
  mongoModel: MongoCompanyJobBoard,
  firebaseModel: CompanyJobBoardFirebaseModel,
  objectIdFields: ['submittedByUserId'],
  dateFields: ['lastCheckedAt', 'lastSuccessfulSyncAt', 'createdAt', 'updatedAt']
});
