const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const PlanFirebaseModel = new FirebaseBaseModel({
  name: 'Plan',
  collectionName: 'plans',
  dateFields: ['createdAt', 'updatedAt'],
  uniqueKeys: [['slug']],
  defaults: () => ({
    description: '',
    currency: 'USD',
    badge: '',
    features: [],
    entitlements: {
      resumesPerWeek: 10,
      analysesPerWeek: 10,
      coverLettersPerWeek: 10,
      jobSearchesPerWeek: 50,
      pdfAndDocxExport: true
    },
    active: true
  })
});

module.exports = PlanFirebaseModel;
