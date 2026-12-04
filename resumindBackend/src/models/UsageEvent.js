const mongoose = require('mongoose');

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

module.exports = mongoose.model('UsageEvent', usageEventSchema);
