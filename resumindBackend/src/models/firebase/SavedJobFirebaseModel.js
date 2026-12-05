const { FirebaseBaseModel } = require('./FirebaseBaseModel');
const JobFirebaseModel = require('./JobFirebaseModel');

const SavedJobFirebaseModel = new FirebaseBaseModel({
  name: 'SavedJob',
  collectionName: 'savedjobs',
  dateFields: ['savedAt', 'createdAt', 'updatedAt'],
  uniqueKeys: [['userId', 'jobId']],
  populateMap: {
    jobId: JobFirebaseModel
  },
  defaults: () => ({
    state: 'saved',
    tags: [],
    notes: '',
    matchResult: null,
    savedAt: new Date()
  })
});

module.exports = SavedJobFirebaseModel;
