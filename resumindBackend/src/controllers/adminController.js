const User = require('../models/User');
const Resume = require('../models/Resume');
const CoverLetter = require('../models/CoverLetter');
const Analysis = require('../models/Analysis');
const Job = require('../models/Job');
const ProviderConfig = require('../models/ProviderConfig');
const CompanyJobBoard = require('../models/CompanyJobBoard');
const Plan = require('../models/Plan');
const AuditEvent = require('../models/AuditEvent');
const { ensureDefaultsSeeded, ADAPTERS } = require('../services/jobs/jobOrchestrator');
const { ensurePlansSeeded } = require('../controllers/saasController');
const { connectDB } = require('../config/db');
const {
  getDualDbDiagnostics,
  syncMongoToFirebase,
  syncFirebaseToMongo,
  syncBothDirections
} = require('../services/dbSyncService');
const { z } = require('zod');

async function getOverview(req, res, next) {
  try {
    await connectDB();
    await ensureDefaultsSeeded();
    const [users, resumes, coverLetters, analyses, jobs, providers] = await Promise.all([
      User.countDocuments(),
      Resume.countDocuments(),
      CoverLetter.countDocuments(),
      Analysis.countDocuments(),
      Job.countDocuments(),
      ProviderConfig.find().lean()
    ]);

    res.status(200).json({
      success: true,
      data: {
        metrics: { users, resumes, coverLetters, analyses, jobs },
        providers
      }
    });
  } catch (error) {
    next(error);
  }
}

async function listUsers(req, res, next) {
  try {
    await connectDB();
    const users = await User.find()
      .select('name email role accountStatus planSlug createdAt weeklyUsage')
      .sort({ createdAt: -1 })
      .limit(100);
    res.status(200).json({
      success: true,
      data: { users: users.map((u) => u.toJSON()) }
    });
  } catch (error) {
    next(error);
  }
}

const userStatusSchema = z.object({
  accountStatus: z.enum(['active', 'suspended']).optional(),
  planSlug: z.enum(['free', 'pro', 'premium']).optional(),
  role: z.enum(['user', 'admin']).optional()
});

async function updateUserStatus(req, res, next) {
  try {
    const validated = userStatusSchema.parse(req.body);
    await connectDB();
    const user = await User.findByIdAndUpdate(req.params.userId, { $set: validated }, { new: true });
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });

    AuditEvent.create({
      actorId: req.adminUser._id,
      action: 'admin.user_updated',
      target: String(user._id),
      outcome: 'success',
      safeMetadata: validated
    }).catch(() => {});

    res.status(200).json({ success: true, data: { user: user.toJSON() } });
  } catch (error) {
    next(error);
  }
}

async function listProviders(req, res, next) {
  try {
    await connectDB();
    await ensureDefaultsSeeded();
    const providers = await ProviderConfig.find().sort({ providerId: 1 }).lean();
    res.status(200).json({ success: true, data: { providers } });
  } catch (error) {
    next(error);
  }
}

async function updateProvider(req, res, next) {
  try {
    const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);
    await connectDB();
    const provider = await ProviderConfig.findOneAndUpdate(
      { providerId: req.params.providerId },
      { $set: { enabled, healthStatus: enabled ? 'healthy' : 'disabled' } },
      { new: true }
    );
    if (!provider) return res.status(404).json({ success: false, error: 'Provider not found.' });

    AuditEvent.create({
      actorId: req.adminUser._id,
      action: 'admin.provider_toggled',
      target: req.params.providerId,
      outcome: 'success',
      safeMetadata: { enabled }
    }).catch(() => {});

    res.status(200).json({ success: true, data: { provider } });
  } catch (error) {
    next(error);
  }
}

async function checkProviderHealth(req, res, next) {
  try {
    await connectDB();
    const checks = await Promise.allSettled(
      ADAPTERS.map(async (adapter) => {
        const result = await adapter.healthCheck();
        return { providerId: adapter.providerId, displayName: adapter.displayName, ...result };
      })
    );
    const health = checks.map((c, idx) =>
      c.status === 'fulfilled'
        ? c.value
        : {
            providerId: ADAPTERS[idx].providerId,
            displayName: ADAPTERS[idx].displayName,
            status: 'error',
            error: c.reason?.message || 'Health check failed'
          }
    );
    res.status(200).json({ success: true, data: { health } });
  } catch (error) {
    next(error);
  }
}

async function listAdminPlans(req, res, next) {
  try {
    await connectDB();
    await ensurePlansSeeded();
    const plans = await Plan.find().sort({ priceMonthly: 1 }).lean();
    res.status(200).json({ success: true, data: { plans } });
  } catch (error) {
    next(error);
  }
}

async function updatePlan(req, res, next) {
  try {
    const { priceMonthly, active, entitlements } = req.body || {};
    await connectDB();
    const update = {};
    if (typeof priceMonthly === 'number') update.priceMonthly = priceMonthly;
    if (typeof active === 'boolean') update.active = active;
    if (entitlements && typeof entitlements === 'object') update.entitlements = entitlements;

    const plan = await Plan.findByIdAndUpdate(req.params.planId, { $set: update }, { new: true });
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found.' });
    res.status(200).json({ success: true, data: { plan } });
  } catch (error) {
    next(error);
  }
}

async function toggleBoard(req, res, next) {
  try {
    const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);
    await connectDB();
    const board = await CompanyJobBoard.findByIdAndUpdate(
      req.params.boardId,
      { $set: { enabled } },
      { new: true }
    );
    if (!board) return res.status(404).json({ success: false, error: 'Board not found.' });
    res.status(200).json({ success: true, data: { board } });
  } catch (error) {
    next(error);
  }
}

async function listAuditEvents(req, res, next) {
  try {
    await connectDB();
    const events = await AuditEvent.find().sort({ createdAt: -1 }).limit(100).lean();
    res.status(200).json({ success: true, data: { events } });
  } catch (error) {
    next(error);
  }
}

async function getDbStatus(req, res, next) {
  try {
    const diagnostics = await getDualDbDiagnostics();
    res.status(200).json({ success: true, data: diagnostics });
  } catch (error) {
    next(error);
  }
}

async function syncDatabases(req, res, next) {
  try {
    const { direction } = z
      .object({
        direction: z
          .enum(['mongo-to-firebase', 'firebase-to-mongo', 'both'])
          .optional()
          .default('mongo-to-firebase')
      })
      .parse(req.body || {});

    let result;
    if (direction === 'firebase-to-mongo') {
      result = await syncFirebaseToMongo();
    } else if (direction === 'both') {
      result = await syncBothDirections();
    } else {
      result = await syncMongoToFirebase();
    }

    AuditEvent.create({
      actorId: req.adminUser._id,
      action: 'admin.db_sync',
      target: direction,
      outcome: 'success',
      safeMetadata: { direction }
    }).catch(() => {});

    res.status(200).json({
      success: true,
      message: `Database sync (${direction}) completed`,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getOverview,
  listUsers,
  updateUserStatus,
  listProviders,
  updateProvider,
  checkProviderHealth,
  listAdminPlans,
  updatePlan,
  toggleBoard,
  listAuditEvents,
  getDbStatus,
  syncDatabases
};
