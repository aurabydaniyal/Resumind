const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      enum: ['free', 'pro', 'premium']
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    priceMonthly: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    badge: { type: String, default: '' },
    features: [{ type: String }],
    entitlements: {
      resumesPerWeek: { type: Number, default: 10 },
      analysesPerWeek: { type: Number, default: 10 },
      coverLettersPerWeek: { type: Number, default: 10 },
      jobSearchesPerWeek: { type: Number, default: 50 },
      emailDraftsPerWeek: { type: Number, default: 25 },
      pdfAndDocxExport: { type: Boolean, default: true }
    },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);
