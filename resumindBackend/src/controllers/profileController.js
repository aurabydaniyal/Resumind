const { z } = require('zod');
const User = require('../models/User');
const Resume = require('../models/Resume');
const ResumeVersion = require('../models/ResumeVersion');
const CoverLetter = require('../models/CoverLetter');
const Analysis = require('../models/Analysis');
const SavedJob = require('../models/SavedJob');
const Recruiter = require('../models/Recruiter');
const Application = require('../models/Application');
const EmailDraft = require('../models/EmailDraft');
const AuditEvent = require('../models/AuditEvent');
const { connectDB } = require('../config/db');

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  profile: z
    .object({
      headline: z.string().trim().max(150).optional().default(''),
      location: z.string().trim().max(120).optional().default(''),
      bio: z.string().trim().max(1000).optional().default(''),
      linkedin: z.string().trim().max(250).optional().default(''),
      github: z.string().trim().max(250).optional().default(''),
      website: z.string().trim().max(250).optional().default('')
    })
    .optional()
});

const preferencesSchema = z.object({
  targetRoles: z.array(z.string().trim().max(100)).max(10).optional(),
  workplaceTypes: z.array(z.enum(['remote', 'hybrid', 'onsite'])).optional(),
  locations: z.array(z.string().trim().max(100)).max(10).optional(),
  minSalary: z.number().min(0).nullable().optional(),
  currency: z.string().trim().max(10).optional(),
  onboardingCompleted: z.boolean().optional()
});

async function getProfile(req, res, next) {
  try {
    await connectDB();
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });
    await user.syncWeeklyQuota();
    res.status(200).json({ success: true, data: { user: user.toJSON() } });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const validated = profileUpdateSchema.parse(req.body);
    await connectDB();
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });

    if (validated.name) user.name = validated.name;
    if (validated.profile) user.profile = { ...(user.profile?.toObject?.() || user.profile || {}), ...validated.profile };
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: user.toJSON() }
    });
  } catch (error) {
    next(error);
  }
}

async function updatePreferences(req, res, next) {
  try {
    const validated = preferencesSchema.parse(req.body);
    await connectDB();
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });

    user.preferences = {
      ...(user.preferences?.toObject?.() || user.preferences || {}),
      ...validated
    };
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Job preferences saved',
      data: { user: user.toJSON() }
    });
  } catch (error) {
    next(error);
  }
}

async function exportAccountData(req, res, next) {
  try {
    await connectDB();
    const [user, resumes, versions, coverLetters, analyses, savedJobs, recruiters, applications, emailDrafts] =
      await Promise.all([
        User.findById(req.user.id),
        Resume.find({ userId: req.user.id }).lean(),
        ResumeVersion.find({ userId: req.user.id }).lean(),
        CoverLetter.find({ userId: req.user.id }).lean(),
        Analysis.find({ userId: req.user.id }).lean(),
        SavedJob.find({ userId: req.user.id }).populate('jobId').lean(),
        Recruiter.find({ userId: req.user.id }).lean(),
        Application.find({ userId: req.user.id }).lean(),
        EmailDraft.find({ userId: req.user.id }).lean()
      ]);

    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });

    AuditEvent.create({
      actorId: user._id,
      action: 'account.data_export',
      outcome: 'success'
    }).catch(() => {});

    res.status(200).json({
      success: true,
      data: {
        exportedAt: new Date().toISOString(),
        account: user.toJSON(),
        resumes,
        resumeVersions: versions,
        coverLetters,
        analyses,
        savedJobs,
        recruiters,
        applications,
        emailDrafts
      }
    });
  } catch (error) {
    next(error);
  }
}

async function deleteAccount(req, res, next) {
  try {
    const { password } = req.body || {};
    if (!password) {
      return res.status(400).json({ success: false, error: 'Please enter your password to confirm account deletion.' });
    }
    await connectDB();
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });

    const valid = await user.comparePassword(String(password));
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Incorrect password.' });
    }

    await Promise.all([
      Resume.deleteMany({ userId: user._id }),
      ResumeVersion.deleteMany({ userId: user._id }),
      CoverLetter.deleteMany({ userId: user._id }),
      Analysis.deleteMany({ userId: user._id }),
      SavedJob.deleteMany({ userId: user._id }),
      Recruiter.deleteMany({ userId: user._id }),
      Application.deleteMany({ userId: user._id }),
      EmailDraft.deleteMany({ userId: user._id }),
      User.deleteOne({ _id: user._id })
    ]);

    res.status(200).json({
      success: true,
      message: 'Your account and all personal workspace data have been permanently deleted.'
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  updatePreferences,
  exportAccountData,
  deleteAccount
};
