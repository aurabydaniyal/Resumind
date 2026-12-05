const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const UsageEventFirebaseModel = require('./firebase/UsageEventFirebaseModel');

const usageEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    feature: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1, min: 1 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

const MongoUsageEvent = mongoose.model('UsageEvent', usageEventSchema);
module.exports = createDualModel({
  mongoModel: MongoUsageEvent,
  firebaseModel: UsageEventFirebaseModel,
  objectIdFields: ['userId'],
  dateFields: ['createdAt', 'updatedAt']
});
