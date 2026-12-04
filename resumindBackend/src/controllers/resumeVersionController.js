const ResumeVersion = require('../models/ResumeVersion');
const { connectDB } = require('../config/db');
const { z } = require('zod');

const updateVersionSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  tailoredData: z.record(z.any()).optional(),
  approvalStatus: z.enum(['draft', 'approved', 'archived']).optional()
});

async function listVersions(req, res, next) {
  try {
    await connectDB();
    const versions = await ResumeVersion.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.status(200).json({ success: true, data: { versions } });
  } catch (error) {
    next(error);
  }
}

async function getVersionById(req, res, next) {
  try {
    await connectDB();
    const version = await ResumeVersion.findOne({ _id: req.params.id, userId: req.user.id });
    if (!version) {
      return res.status(404).json({ success: false, error: 'Resume version not found.' });
    }
    res.status(200).json({ success: true, data: { version } });
  } catch (error) {
    next(error);
  }
}

async function updateVersion(req, res, next) {
  try {
    const validated = updateVersionSchema.parse(req.body);
    await connectDB();
    const version = await ResumeVersion.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: validated },
      { new: true }
    );
    if (!version) {
      return res.status(404).json({ success: false, error: 'Resume version not found.' });
    }
    res.status(200).json({ success: true, message: 'Resume version updated', data: { version } });
  } catch (error) {
    next(error);
  }
}

async function deleteVersion(req, res, next) {
  try {
    await connectDB();
    const result = await ResumeVersion.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!result) {
      return res.status(404).json({ success: false, error: 'Resume version not found.' });
    }
    res.status(200).json({ success: true, message: 'Resume version deleted' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listVersions,
  getVersionById,
  updateVersion,
  deleteVersion
};
