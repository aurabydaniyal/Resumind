const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const AnalysisFirebaseModel = new FirebaseBaseModel({
  name: 'Analysis',
  collectionName: 'analyses',
  dateFields: ['createdAt', 'updatedAt'],
  defaults: () => ({
    resumeTitle: 'Uploaded Resume Analysis',
    targetRole: '',
    jobDescription: '',
    strengths: [],
    issues: [],
    keywordGaps: [],
    rewriteSuggestions: [],
    disclaimer:
      'This score is an automated estimation based on standard ATS best practices and resume structure guidelines. It is not a guarantee of employment or ATS pass-through.'
  })
});

module.exports = AnalysisFirebaseModel;
