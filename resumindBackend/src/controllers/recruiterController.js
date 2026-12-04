const Recruiter = require('../models/Recruiter');
const { recruiterCreateSchema, recruiterUpdateSchema } = require('../validators/workspaceValidators');
const { connectDB } = require('../config/db');

async function createRecruiter(req, res, next) {
  try {
    const validated = recruiterCreateSchema.parse(req.body);
    await connectDB();
    const recruiter = await Recruiter.create({ ...validated, userId: req.user.id });
    res.status(201).json({ success: true, data: { recruiter } });
  } catch (error) {
    next(error);
  }
}

async function listRecruiters(req, res, next) {
  try {
    await connectDB();
    const filter = { userId: req.user.id };
    if (req.query.company) {
      filter.company = new RegExp(String(req.query.company).trim(), 'i');
    }
    const recruiters = await Recruiter.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: { recruiters } });
  } catch (error) {
    next(error);
  }
}

async function getRecruiterById(req, res, next) {
  try {
    await connectDB();
    const recruiter = await Recruiter.findOne({ _id: req.params.id, userId: req.user.id });
    if (!recruiter) return res.status(404).json({ success: false, error: 'Recruiter not found.' });
    res.status(200).json({ success: true, data: { recruiter } });
  } catch (error) {
    next(error);
  }
}

async function updateRecruiter(req, res, next) {
  try {
    const validated = recruiterUpdateSchema.parse(req.body);
    await connectDB();
    const recruiter = await Recruiter.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: validated },
      { new: true }
    );
    if (!recruiter) return res.status(404).json({ success: false, error: 'Recruiter not found.' });
    res.status(200).json({ success: true, data: { recruiter } });
  } catch (error) {
    next(error);
  }
}

async function deleteRecruiter(req, res, next) {
  try {
    await connectDB();
    const deleted = await Recruiter.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ success: false, error: 'Recruiter not found.' });
    res.status(200).json({ success: true, message: 'Recruiter deleted' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createRecruiter,
  listRecruiters,
  getRecruiterById,
  updateRecruiter,
  deleteRecruiter
};
