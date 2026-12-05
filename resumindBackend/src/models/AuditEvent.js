const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const AuditEventFirebaseModel = require('./firebase/AuditEventFirebaseModel');

const auditEventSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    action: { type: String, required: true, trim: true },
    target: { type: String, default: '' },
    outcome: {
      type: String,
      enum: ['success', 'failure', 'denied'],
      default: 'success'
    },
    safeMetadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

auditEventSchema.index({ createdAt: -1 });

const MongoAuditEvent = mongoose.model('AuditEvent', auditEventSchema);
module.exports = createDualModel({
  mongoModel: MongoAuditEvent,
  firebaseModel: AuditEventFirebaseModel,
  objectIdFields: ['actorId'],
  dateFields: ['createdAt', 'updatedAt']
});
