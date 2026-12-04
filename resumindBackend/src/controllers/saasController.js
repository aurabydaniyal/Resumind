const Plan = require('../models/Plan');
const User = require('../models/User');
const { config } = require('../config/env');
const { connectDB } = require('../config/db');

const DEFAULT_PLANS = [
  {
    slug: 'free',
    name: 'Starter Free',
    description: 'Essential ATS resume building, cover letter studio, and live job matching.',
    priceMonthly: 0,
    currency: 'USD',
    badge: 'Current Default',
    features: [
      '10 Resume Builds / week (5 ATS templates + unlimited editing)',
      '10 AI ATS Rubric Analyses / week',
      '10 AI Cover Letters / week (3 A4 templates)',
      '50 Multi-Provider Job Searches / week',
      'Selectable-text PDF & ATS DOCX exports',
      'Application Pipeline & Recruiter CRM'
    ],
    entitlements: {
      resumesPerWeek: 10,
      analysesPerWeek: 10,
      coverLettersPerWeek: 10,
      jobSearchesPerWeek: 50,
      emailDraftsPerWeek: 25,
      pdfAndDocxExport: true
    }
  },
  {
    slug: 'pro',
    name: 'Career Pro',
    description: '3x expanded weekly AI quotas for active job seekers and career switchers.',
    priceMonthly: 15,
    currency: 'USD',
    badge: 'Most Popular',
    features: [
      '30 Resume Builds / week + unlimited tailored versions',
      '30 AI ATS Rubric Analyses / week',
      '30 AI Cover Letters / week',
      '150 Multi-Provider Job Searches / week',
      '75 AI Recruiter Email Drafts / week',
      'All PDF & DOCX export templates'
    ],
    entitlements: {
      resumesPerWeek: 30,
      analysesPerWeek: 30,
      coverLettersPerWeek: 30,
      jobSearchesPerWeek: 150,
      emailDraftsPerWeek: 75,
      pdfAndDocxExport: true
    }
  },
  {
    slug: 'premium',
    name: 'Executive Suite',
    description: '5x priority weekly quotas for intensive executive transitions and high-volume outreach.',
    priceMonthly: 29,
    currency: 'USD',
    badge: 'Maximum Scale',
    features: [
      '50 Resume Builds / week',
      '50 AI ATS Rubric Analyses / week',
      '50 AI Cover Letters / week',
      '250 Multi-Provider Job Searches / week',
      '125 AI Recruiter Email Drafts / week',
      'Priority ATS board matching & export history'
    ],
    entitlements: {
      resumesPerWeek: 50,
      analysesPerWeek: 50,
      coverLettersPerWeek: 50,
      jobSearchesPerWeek: 250,
      emailDraftsPerWeek: 125,
      pdfAndDocxExport: true
    }
  }
];

async function ensurePlansSeeded() {
  const count = await Plan.countDocuments();
  if (count === 0) {
    await Plan.insertMany(DEFAULT_PLANS, { ordered: false }).catch(() => {});
  }
}

async function listPlans(req, res, next) {
  try {
    await connectDB();
    await ensurePlansSeeded();
    const plans = await Plan.find({ active: true }).sort({ priceMonthly: 1 }).lean();
    res.status(200).json({
      success: true,
      data: {
        plans,
        billingEnabled: Boolean(config.BILLING_PROVIDER && config.BILLING_SECRET_KEY)
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getUsage(req, res, next) {
  try {
    await connectDB();
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });
    const quota = await user.syncWeeklyQuota();
    res.status(200).json({
      success: true,
      data: {
        planSlug: user.planSlug || 'free',
        quota
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getSubscription(req, res, next) {
  try {
    await connectDB();
    const user = await User.findById(req.user.id).select('planSlug').lean();
    res.status(200).json({
      success: true,
      data: {
        planSlug: user?.planSlug || 'free',
        status: 'active',
        billingEnabled: Boolean(config.BILLING_PROVIDER && config.BILLING_SECRET_KEY)
      }
    });
  } catch (error) {
    next(error);
  }
}

async function createCheckout(req, res) {
  if (!config.BILLING_PROVIDER || !config.BILLING_SECRET_KEY) {
    return res.status(503).json({
      success: false,
      code: 'BILLING_NOT_CONFIGURED',
      error: 'Online billing is not yet activated for this workspace. Free tier access remains active.'
    });
  }
  return res.status(501).json({
    success: false,
    error: 'Checkout integration ready for provider webhook binding.'
  });
}

module.exports = {
  DEFAULT_PLANS,
  ensurePlansSeeded,
  listPlans,
  getUsage,
  getSubscription,
  createCheckout
};
