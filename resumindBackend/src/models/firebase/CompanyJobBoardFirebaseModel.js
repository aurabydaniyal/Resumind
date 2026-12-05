const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const CompanyJobBoardFirebaseModel = new FirebaseBaseModel({
  name: 'CompanyJobBoard',
  collectionName: 'companyjobboards',
  dateFields: ['lastCheckedAt', 'lastSuccessfulSyncAt', 'createdAt', 'updatedAt'],
  uniqueKeys: [['provider', 'boardIdentifier']],
  defaults: () => ({
    careersPageUrl: '',
    region: 'Global',
    enabled: true,
    verificationStatus: 'verified',
    submittedByUserId: null,
    lastCheckedAt: null,
    lastSuccessfulSyncAt: null
  })
});

module.exports = CompanyJobBoardFirebaseModel;
