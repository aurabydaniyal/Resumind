const CoverLetter = require('../models/CoverLetter');
const { coverLetterCreateSchema, coverLetterUpdateSchema } = require('../validators/workspaceValidators');
const { connectDB } = require('../config/db');

async function createCoverLetter(req, res, next) {
  try {
    const validated = coverLetterCreateSchema.parse(req.body);
    await connectDB();

    const coverLetter = await CoverLetter.create({
      ...validated,
      userId: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Cover letter saved successfully',
      data: { coverLetter }
    });
  } catch (error) {
    next(error);
  }
}

async function listCoverLetters(req, res, next) {
  try {
    await connectDB();
    const coverLetters = await CoverLetter.find({ userId: req.user.id })
      .select('title targetRole companyName selectedTemplate accentColor tone updatedAt createdAt')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      data: { coverLetters }
    });
  } catch (error) {
    next(error);
  }
}

async function getCoverLetterById(req, res, next) {
  try {
    await connectDB();
    const coverLetter = await CoverLetter.findOne({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!coverLetter) {
      return res.status(404).json({
        success: false,
        error: 'Cover letter not found or access unauthorized.'
      });
    }

    res.status(200).json({
      success: true,
      data: { coverLetter }
    });
  } catch (error) {
    next(error);
  }
}

async function updateCoverLetter(req, res, next) {
  try {
    const validated = coverLetterUpdateSchema.parse(req.body);
    await connectDB();

    const coverLetter = await CoverLetter.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: validated },
      { new: true, runValidators: true }
    );

    if (!coverLetter) {
      return res.status(404).json({
        success: false,
        error: 'Cover letter not found or access unauthorized.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Cover letter updated successfully',
      data: { coverLetter }
    });
  } catch (error) {
    next(error);
  }
}

async function deleteCoverLetter(req, res, next) {
  try {
    await connectDB();
    const result = await CoverLetter.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Cover letter not found or access unauthorized.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Cover letter deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createCoverLetter,
  listCoverLetters,
  getCoverLetterById,
  updateCoverLetter,
  deleteCoverLetter
};
