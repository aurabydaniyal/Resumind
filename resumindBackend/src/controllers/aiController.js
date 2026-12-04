const aiProvider = require('../services/aiProvider');
const Analysis = require('../models/Analysis');
const Resume = require('../models/Resume');
const ResumeVersion = require('../models/ResumeVersion');
const Job = require('../models/Job');
const SavedJob = require('../models/SavedJob');
const User = require('../models/User');
const UsageEvent = require('../models/UsageEvent');
const {
  analyzeResumeSchema,
  improveResumeSchema,
  parseResumeSchema,
  generateCoverLetterSchema,
  matchJobSchema,
  tailorResumeSchema,
  generateEmailSchema
} = require('../validators/aiValidators');
const { connectDB } = require('../config/db');

async function analyzeResume(req, res, next) {
  try {
    const validated = analyzeResumeSchema.parse(req.body);

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required to run AI resume analysis.'
      });
    }

    await connectDB();
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User account not found.'
      });
    }

    const quota = await user.syncWeeklyQuota();
    if (quota.analysesRemaining <= 0) {
      return res.status(429).json({
        success: false,
        code: 'WEEKLY_LIMIT_REACHED',
        limitType: 'analysis',
        error: 'You have reached your weekly limit of 10 ATS resume analyses. Your quota will automatically reset when the timer completes.',
        quota
      });
    }

    const result = await aiProvider.analyzeResume({
      resumeText: validated.resumeText,
      targetRole: validated.targetRole,
      jobDescription: validated.jobDescription
    });

    let savedAnalysis = null;
    let updatedQuota = null;

    try {
      savedAnalysis = await Analysis.create({
        userId: user._id,
        resumeId: validated.resumeId || undefined,
        resumeTitle: validated.resumeTitle || 'Uploaded Resume Analysis',
        targetRole: validated.targetRole || '',
        jobDescription: validated.jobDescription || '',
        overallScore: result.overallScore,
        scoreBreakdown: result.scoreBreakdown,
        strengths: result.strengths,
        issues: result.issues,
        keywordGaps: result.keywordGaps,
        rewriteSuggestions: result.rewriteSuggestions,
        disclaimer: result.disclaimer
      });

      user.weeklyUsage.analysesRun = (user.weeklyUsage.analysesRun || 0) + 1;
      await user.save();
      updatedQuota = user.getQuotaSummary();
      UsageEvent.create({ userId: user._id, feature: 'ai_analysis' }).catch(() => {});
    } catch (dbErr) {
      console.warn('Could not auto-save analysis record to DB:', dbErr.message);
    }

    res.status(200).json({
      success: true,
      message: 'Resume analyzed successfully',
      data: {
        analysis: result,
        analysisId: savedAnalysis ? savedAnalysis._id : null,
        ...(updatedQuota && { quota: updatedQuota })
      }
    });
  } catch (error) {
    next(error);
  }
}

async function improveResume(req, res, next) {
  try {
    const validated = improveResumeSchema.parse(req.body);

    const result = await aiProvider.improveResume({
      resumeData: validated.resumeData,
      targetJobDescription: validated.targetJobDescription,
      targetRole: validated.targetRole,
      focusSection: validated.focusSection
    });

    res.status(200).json({
      success: true,
      message: 'Resume improvement proposals generated',
      data: {
        improvements: result
      }
    });
  } catch (error) {
    next(error);
  }
}

async function parseResume(req, res, next) {
  try {
    const validated = parseResumeSchema.parse(req.body);
    const parsedResume = await aiProvider.parseResumeText({ resumeText: validated.resumeText });

    await connectDB();
    UsageEvent.create({ userId: req.user.id, feature: 'resume_parse' }).catch(() => {});

    res.status(200).json({
      success: true,
      message: 'Resume parsed into structured sections',
      data: { parsedResume }
    });
  } catch (error) {
    next(error);
  }
}

async function generateCoverLetter(req, res, next) {
  try {
    const validated = generateCoverLetterSchema.parse(req.body);
    await connectDB();

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User account not found.' });
    }

    const quota = await user.syncWeeklyQuota();
    if (quota.coverLettersRemaining <= 0) {
      return res.status(429).json({
        success: false,
        code: 'WEEKLY_LIMIT_REACHED',
        limitType: 'coverLetter',
        error: 'You have reached your weekly limit of AI cover letter generations. Your quota will automatically reset when the timer completes.',
        quota
      });
    }

    let resumeData = validated.resumeData || null;
    if (!validated.resumeText && validated.resumeId) {
      const found = await Resume.findOne({ _id: validated.resumeId, userId: req.user.id }).lean();
      if (!found) {
        return res.status(404).json({ success: false, error: 'Selected resume not found.' });
      }
      resumeData = found;
    }

    if (!validated.resumeText && !resumeData) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a resume file or select one of your saved resumes to generate a cover letter.'
      });
    }

    const generated = await aiProvider.generateCoverLetter({
      resumeText: validated.resumeText,
      resumeData,
      targetRole: validated.targetRole,
      companyName: validated.companyName,
      hiringManager: validated.hiringManager,
      jobDescription: validated.jobDescription,
      tone: validated.tone
    });

    user.weeklyUsage.coverLettersGenerated = (user.weeklyUsage.coverLettersGenerated || 0) + 1;
    await user.save();
    UsageEvent.create({ userId: user._id, feature: 'cover_letter_generate' }).catch(() => {});

    const todayStr = new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    res.status(200).json({
      success: true,
      message: 'Tailored cover letter generated successfully',
      data: {
        coverLetter: {
          ...generated,
          targetRole: validated.targetRole || resumeData?.targetRole || '',
          companyName: validated.companyName || generated.recipientInfo?.company || '',
          hiringManager: validated.hiringManager || generated.recipientInfo?.name || 'Hiring Manager',
          selectedTemplate: validated.selectedTemplate || 'modern',
          accentColor: validated.accentColor || '#2563eb',
          tone: validated.tone || 'professional',
          sourceResumeId: validated.resumeId || undefined,
          jobId: validated.jobId || undefined,
          date: todayStr
        },
        quota: user.getQuotaSummary()
      }
    });
  } catch (error) {
    next(error);
  }
}

async function matchJob(req, res, next) {
  try {
    const validated = matchJobSchema.parse(req.body);
    await connectDB();

    let job = validated.jobData || null;
    if (!job && validated.jobId) {
      job = await Job.findById(validated.jobId).lean();
    }
    if (!job) {
      return res.status(404).json({ success: false, error: 'Target job listing not found.' });
    }

    let resumeData = validated.resumeData || null;
    if (!validated.resumeText && validated.resumeId) {
      resumeData = await Resume.findOne({ _id: validated.resumeId, userId: req.user.id }).lean();
    }
    if (!validated.resumeText && !resumeData) {
      return res.status(400).json({
        success: false,
        error: 'Please select a saved resume or provide resume text to compute compatibility.'
      });
    }

    const matchResult = await aiProvider.analyzeJobMatch({
      resumeData,
      resumeText: validated.resumeText,
      job
    });

    if (validated.jobId) {
      SavedJob.updateOne(
        { userId: req.user.id, jobId: validated.jobId },
        { $set: { matchResult } }
      ).catch(() => {});
    }

    UsageEvent.create({ userId: req.user.id, feature: 'job_match' }).catch(() => {});

    res.status(200).json({
      success: true,
      data: { matchResult }
    });
  } catch (error) {
    next(error);
  }
}

async function tailorResume(req, res, next) {
  try {
    const validated = tailorResumeSchema.parse(req.body);
    await connectDB();

    const sourceResume = await Resume.findOne({
      _id: validated.resumeId,
      userId: req.user.id
    }).lean();

    if (!sourceResume) {
      return res.status(404).json({ success: false, error: 'Source resume not found.' });
    }

    let job = validated.jobData || null;
    if (!job && validated.jobId) {
      job = await Job.findById(validated.jobId).lean();
    }
    if (!job) {
      return res.status(404).json({ success: false, error: 'Target job listing not found.' });
    }

    const tailored = await aiProvider.tailorResumeForJob({
      resumeData: sourceResume,
      job
    });

    const version = await ResumeVersion.create({
      userId: req.user.id,
      sourceResumeId: sourceResume._id,
      jobId: job._id || undefined,
      title: tailored.tailoredData.title,
      targetRole: job.title || sourceResume.targetRole || '',
      companyName: job.company || '',
      tailoredData: tailored.tailoredData,
      changeSummary: tailored.changeSummary,
      validationWarnings: tailored.validationWarnings,
      modelVersion: tailored.modelVersion,
      promptVersion: tailored.promptVersion,
      approvalStatus: 'draft'
    });

    await User.updateOne(
      { _id: req.user.id },
      { $inc: { 'weeklyUsage.tailoredVersionsCreated': 1 } }
    ).catch(() => {});
    UsageEvent.create({ userId: req.user.id, feature: 'resume_tailor' }).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Tailored resume version created for review',
      data: { version }
    });
  } catch (error) {
    next(error);
  }
}

async function generateEmail(req, res, next) {
  try {
    const validated = generateEmailSchema.parse(req.body);
    await connectDB();

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    const quota = await user.syncWeeklyQuota();
    if (quota.emailDraftsRemaining <= 0) {
      return res.status(429).json({
        success: false,
        code: 'WEEKLY_LIMIT_REACHED',
        limitType: 'email',
        error: 'Weekly email draft generation limit reached. Your quota resets automatically.',
        quota
      });
    }

    let resumeSummary = '';
    if (validated.resumeId) {
      const resume = await Resume.findOne({ _id: validated.resumeId, userId: req.user.id }).lean();
      if (resume) {
        resumeSummary = `${resume.summary || ''}\nSkills: ${(resume.skills || [])
          .flatMap((g) => g.items || [])
          .join(', ')}`;
      }
    }

    const draft = await aiProvider.generateRecruiterEmail({
      emailType: validated.emailType,
      candidateName: user.name,
      resumeSummary,
      jobTitle: validated.jobTitle,
      companyName: validated.companyName,
      recruiterName: validated.recruiterName,
      notes: validated.notes
    });

    user.weeklyUsage.emailDraftsGenerated = (user.weeklyUsage.emailDraftsGenerated || 0) + 1;
    await user.save();
    UsageEvent.create({ userId: user._id, feature: 'email_generate' }).catch(() => {});

    res.status(200).json({
      success: true,
      data: {
        draft,
        quota: user.getQuotaSummary()
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  analyzeResume,
  improveResume,
  parseResume,
  generateCoverLetter,
  matchJob,
  tailorResume,
  generateEmail
};
