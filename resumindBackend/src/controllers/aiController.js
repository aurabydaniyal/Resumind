const aiProvider = require('../services/aiProvider');
const Analysis = require('../models/Analysis');
const User = require('../models/User');
const { analyzeResumeSchema, improveResumeSchema } = require('../validators/aiValidators');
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

    if (user) {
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
      } catch (dbErr) {
        console.warn('Could not auto-save analysis record to DB:', dbErr.message);
      }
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

module.exports = {
  analyzeResume,
  improveResume
};
