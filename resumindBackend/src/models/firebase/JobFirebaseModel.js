const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const JobFirebaseModel = new FirebaseBaseModel({
  name: 'Job',
  collectionName: 'jobs',
  dateFields: ['createdAt', 'updatedAt'],
  uniqueKeys: [['provider', 'sourceJobId']],
  defaults: () => ({
    location: null,
    country: null,
    isRemote: null,
    workplaceType: 'unknown',
    employmentType: null,
    seniority: null,
    descriptionText: null,
    requiredSkills: [],
    preferredSkills: [],
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: null,
    salaryInterval: null,
    postedAt: null,
    lastVerifiedAt: null,
    importedByUserId: null
  })
});

module.exports = JobFirebaseModel;
