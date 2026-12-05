const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const ProviderConfigFirebaseModel = new FirebaseBaseModel({
  name: 'ProviderConfig',
  collectionName: 'providerconfigs',
  dateFields: ['lastSuccessfulSyncAt', 'createdAt', 'updatedAt'],
  uniqueKeys: [['providerId']],
  defaults: () => ({
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: '',
    healthStatus: 'healthy',
    lastSuccessfulSyncAt: null,
    lastError: null,
    requestCount: 0
  })
});

module.exports = ProviderConfigFirebaseModel;
