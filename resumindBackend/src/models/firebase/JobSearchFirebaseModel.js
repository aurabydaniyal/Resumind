const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const JobSearchFirebaseModel = new FirebaseBaseModel({
  name: 'JobSearch',
  collectionName: 'jobsearches',
  dateFields: ['createdAt', 'updatedAt'],
  defaults: () => ({
    searchFilters: {},
    providerStatuses: [],
    resultCount: 0,
    durationMs: 0
  })
});

module.exports = JobSearchFirebaseModel;
