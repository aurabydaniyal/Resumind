const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const ResumeVersionFirebaseModel = new FirebaseBaseModel({
  name: 'ResumeVersion',
  collectionName: 'resumeversions',
  dateFields: ['createdAt', 'updatedAt'],
  defaults: () => ({
    title: 'Tailored Resume Version',
    targetRole: '',
    companyName: '',
    changeSummary: [],
    validationWarnings: [],
    matchScoreEstimate: null,
    modelVersion: '',
    promptVersion: 'v2.0',
    approvalStatus: 'draft'
  })
});

module.exports = ResumeVersionFirebaseModel;
