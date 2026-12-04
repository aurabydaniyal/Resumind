const Application = require('../models/Application');
const { applicationCreateSchema, applicationUpdateSchema } = require('../validators/workspaceValidators');
const { connectDB } = require('../config/db');
const { z } = require('zod');

const timelineSchema = z.object({
  status: z.string().trim().min(1).max(60),
  note: z.string().trim().max(500).optional().default('')
});

async function createApplication(req, res, next) {
  try {
    const validated = applicationCreateSchema.parse(req.body);
    await connectDB();

    const application = await Application.create({
      ...validated,
      userId: req.user.id,
      appliedAt: validated.status === 'applied' && !validated.appliedAt ? new Date() : validated.appliedAt,
      timeline: [
        {
          status: validated.status === 'custom' && validated.customStatusLabel ? validated.customStatusLabel : validated.status,
          note: 'Application record created',
          date: new Date()
        }
      ]
    });

    res.status(201).json({ success: true, data: { application } });
  } catch (error) {
    next(error);
  }
}

async function listApplications(req, res, next) {
  try {
    await connectDB();
    const applications = await Application.find({ userId: req.user.id })
      .sort({ updatedAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: { applications } });
  } catch (error) {
    next(error);
  }
}

async function getApplicationById(req, res, next) {
  try {
    await connectDB();
    const application = await Application.findOne({ _id: req.params.id, userId: req.user.id });
    if (!application) return res.status(404).json({ success: false, error: 'Application not found.' });
    res.status(200).json({ success: true, data: { application } });
  } catch (error) {
    next(error);
  }
}

async function updateApplication(req, res, next) {
  try {
    const validated = applicationUpdateSchema.parse(req.body);
    await connectDB();

    const existing = await Application.findOne({ _id: req.params.id, userId: req.user.id });
    if (!existing) return res.status(404).json({ success: false, error: 'Application not found.' });

    const statusChanged = validated.status && validated.status !== existing.status;
    Object.assign(existing, validated);

    if (validated.status === 'applied' && !existing.appliedAt) {
      existing.appliedAt = new Date();
    }

    if (statusChanged) {
      existing.timeline.push({
        status:
          validated.status === 'custom' && validated.customStatusLabel
            ? validated.customStatusLabel
            : validated.status,
        note: `Status updated to ${validated.status}`,
        date: new Date()
      });
    }

    await existing.save();
    res.status(200).json({ success: true, data: { application: existing } });
  } catch (error) {
    next(error);
  }
}

async function addTimelineEntry(req, res, next) {
  try {
    const validated = timelineSchema.parse(req.body);
    await connectDB();

    const app = await Application.findOne({ _id: req.params.id, userId: req.user.id });
    if (!app) return res.status(404).json({ success: false, error: 'Application not found.' });

    app.timeline.push({ status: validated.status, note: validated.note, date: new Date() });
    await app.save();
    res.status(200).json({ success: true, data: { application: app } });
  } catch (error) {
    next(error);
  }
}

async function deleteApplication(req, res, next) {
  try {
    await connectDB();
    const deleted = await Application.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ success: false, error: 'Application not found.' });
    res.status(200).json({ success: true, message: 'Application deleted' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  addTimelineEntry,
  deleteApplication
};
