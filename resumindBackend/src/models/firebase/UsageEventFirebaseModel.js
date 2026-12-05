const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const UsageEventFirebaseModel = new FirebaseBaseModel({
  name: 'UsageEvent',
  collectionName: 'usageevents',
  dateFields: ['createdAt', 'updatedAt'],
  defaults: () => ({
    quantity: 1,
    metadata: {}
  })
});

module.exports = UsageEventFirebaseModel;
