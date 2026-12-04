const mongoose = require('mongoose');

const jobSearchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    searchFilters: { type: mongoose.Schema.Types.Mixed, default: {} },
    providerStatuses: [{ type: mongoose.Schema.Types.Mixed }],
    resultCount: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('JobSearch', jobSearchSchema);
