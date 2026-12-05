const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const AuditEventFirebaseModel = new FirebaseBaseModel({
  name: 'AuditEvent',
  collectionName: 'auditevents',
  dateFields: ['createdAt', 'updatedAt'],
  defaults: () => ({
    actorId: null,
    target: '',
    outcome: 'success',
    safeMetadata: {}
  })
});

module.exports = AuditEventFirebaseModel;
