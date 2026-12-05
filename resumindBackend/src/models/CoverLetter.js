const mongoose = require('mongoose');
const { createDualModel } = require('../db/createDualModel');
const CoverLetterFirebaseModel = require('./firebase/CoverLetterFirebaseModel');

const coverLetterSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      trim: true,
      maxlength: 140,
      default: 'Tailored Cover Letter'
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    companyName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    hiringManager: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    selectedTemplate: {
      type: String,
      enum: ['executive', 'modern', 'classic'],
      default: 'modern'
    },
    accentColor: {
      type: String,
      trim: true,
      maxlength: 20,
      default: '#2563eb'
    },
    tone: {
      type: String,
      enum: ['executive', 'professional', 'creative', 'concise'],
      default: 'professional'
    },
    sourceResumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: false
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: false
    },
    senderInfo: {
      fullName: { type: String, trim: true, default: '' },
      title: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      location: { type: String, trim: true, default: '' },
      linkedin: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' }
    },
    date: {
      type: String,
      trim: true,
      default: ''
    },
    recipientInfo: {
      name: { type: String, trim: true, default: 'Hiring Manager' },
      title: { type: String, trim: true, default: '' },
      company: { type: String, trim: true, default: '' },
      location: { type: String, trim: true, default: '' }
    },
    subjectLine: {
      type: String,
      trim: true,
      maxlength: 240,
      default: ''
    },
    salutation: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Dear Hiring Manager,'
    },
    openingParagraph: {
      type: String,
      trim: true,
      maxlength: 2500,
      default: ''
    },
    bodyParagraphs: [{ type: String, trim: true, maxlength: 3000 }],
    keyHighlights: [{ type: String, trim: true, maxlength: 400 }],
    closingParagraph: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ''
    },
    signOff: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Sincerely,'
    }
  },
  {
    timestamps: true
  }
);

coverLetterSchema.index({ userId: 1, updatedAt: -1 });

const MongoCoverLetter = mongoose.model('CoverLetter', coverLetterSchema);
module.exports = createDualModel({
  mongoModel: MongoCoverLetter,
  firebaseModel: CoverLetterFirebaseModel,
  objectIdFields: ['userId', 'sourceResumeId', 'jobId'],
  dateFields: ['createdAt', 'updatedAt']
});
