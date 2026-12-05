const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const ProviderConfigFirebaseModel = require('./firebase/ProviderConfigFirebaseModel');

const providerConfigSchema = new mongoose.Schema(
  {
    providerId: { type: String, required: true, unique: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
    requiresApiKey: { type: Boolean, default: false },
    commercialTermsNote: { type: String, default: '' },
    healthStatus: {
      type: String,
      enum: ['healthy', 'degraded', 'down', 'disabled'],
      default: 'healthy'
    },
    lastSuccessfulSyncAt: { type: Date, default: null },
    lastError: { type: String, default: null },
    requestCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const MongoProviderConfig = mongoose.model('ProviderConfig', providerConfigSchema);
module.exports = createDualModel({
  mongoModel: MongoProviderConfig,
  firebaseModel: ProviderConfigFirebaseModel,
  objectIdFields: [],
  dateFields: ['lastSuccessfulSyncAt', 'createdAt', 'updatedAt']
});
