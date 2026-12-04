const { z } = require('zod');
const Job = require('../models/Job');
const SavedJob = require('../models/SavedJob');
const JobSearch = require('../models/JobSearch');
const ProviderConfig = require('../models/ProviderConfig');
const CompanyJobBoard = require('../models/CompanyJobBoard');
const User = require('../models/User');
const UsageEvent = require('../models/UsageEvent');
const { searchAllProviders, ensureDefaultsSeeded } = require('../services/jobs/jobOrchestrator');
const { stripHtml, extractSkillsFromText, hashJobRecord } = require('../services/jobs/normalizeUtils');
const { validateExternalUrl } = require('../utils/ssrfGuard');
const { connectDB } = require('../config/db');

const searchSchema = z.object({
  query: z.string().trim().max(150).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  workplaceType: z.enum(['all', 'remote', 'hybrid', 'onsite']).optional().default('all'),
  provider: z.string().trim().max(40).optional().default('all'),
  limit: z.number().int().min(1).max(40).optional().default(20)
});

const importUrlSchema = z.object({
  url: z.string().trim().min(8).max(500),
  title: z.string().trim().max(160).optional().default(''),
  company: z.string().trim().max(120).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  workplaceType: z.enum(['remote', 'hybrid', 'onsite', 'unknown']).optional().default('unknown'),
  descriptionText: z.string().trim().max(20000).optional().default('')
});

const importCsvSchema = z.object({
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        company: z.string().trim().min(1).max(120),
        location: z.string().trim().max(120).optional().default('Unspecified'),
        workplaceType: z.enum(['remote', 'hybrid', 'onsite', 'unknown']).optional().default('unknown'),
        applicationUrl: z.string().trim().max(400).optional().default(''),
        descriptionText: z.string().trim().max(15000).optional().default('')
      })
    )
    .min(1)
    .max(25)
});

const boardSubmitSchema = z.object({
  companyName: z.string().trim().min(1).max(120),
  provider: z.enum(['greenhouse', 'lever', 'ashby']),
  boardIdentifier: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/, 'Invalid board identifier'),
  careersPageUrl: z.string().trim().max(300).optional().default(''),
  region: z.string().trim().max(80).optional().default('Global')
});

async function searchJobs(req, res, next) {
  try {
    const filters = searchSchema.parse(req.body || {});
    await connectDB();

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    const quota = await user.syncWeeklyQuota();
    if (quota.jobSearchesRemaining <= 0) {
      return res.status(429).json({
        success: false,
        code: 'WEEKLY_LIMIT_REACHED',
        limitType: 'jobSearch',
        error: 'Weekly job search quota reached. Your quota resets automatically.',
        quota
      });
    }

    const result = await searchAllProviders(filters);

    // Filter out jobs the user explicitly dismissed
    const dismissedDocs = await SavedJob.find({
      userId: req.user.id,
      state: 'dismissed'
    })
      .select('jobId')
      .lean();
    const dismissedSet = new Set(dismissedDocs.map((d) => String(d.jobId)));

    const savedDocs = await SavedJob.find({
      userId: req.user.id,
      state: 'saved'
    })
      .select('jobId matchResult')
      .lean();
    const savedMap = new Map(savedDocs.map((s) => [String(s.jobId), s]));

    const visibleJobs = (result.jobs || [])
      .filter((j) => !j._id || !dismissedSet.has(String(j._id)))
      .map((j) => ({
        ...j,
        descriptionText: stripHtml(j.descriptionText || ''),
        isSaved: j._id ? savedMap.has(String(j._id)) : false,
        matchResult: j._id ? savedMap.get(String(j._id))?.matchResult || null : null
      }));

    user.weeklyUsage.jobSearchesRun = (user.weeklyUsage.jobSearchesRun || 0) + 1;
    await user.save();

    JobSearch.create({
      userId: user._id,
      searchFilters: filters,
      providerStatuses: result.providerStatuses,
      resultCount: visibleJobs.length,
      durationMs: result.durationMs
    }).catch(() => {});

    UsageEvent.create({ userId: user._id, feature: 'job_search' }).catch(() => {});

    res.status(200).json({
      success: true,
      data: {
        jobs: visibleJobs,
        providerStatuses: result.providerStatuses,
        total: visibleJobs.length,
        durationMs: result.durationMs,
        quota: user.getQuotaSummary()
      }
    });
  } catch (error) {
    next(error);
  }
}

async function listSavedJobs(req, res, next) {
  try {
    await connectDB();
    const saved = await SavedJob.find({ userId: req.user.id, state: 'saved' })
      .populate('jobId')
      .sort({ savedAt: -1 })
      .lean();

    const jobs = saved
      .filter((s) => s.jobId)
      .map((s) => ({
        ...s.jobId,
        descriptionText: stripHtml(s.jobId.descriptionText || ''),
        isSaved: true,
        savedAt: s.savedAt,
        notes: s.notes,
        matchResult: s.matchResult || null
      }));

    res.status(200).json({ success: true, data: { jobs } });
  } catch (error) {
    next(error);
  }
}

async function getJobById(req, res, next) {
  try {
    await connectDB();
    const job = await Job.findById(req.params.jobId).lean();
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job listing not found.' });
    }
    const saved = await SavedJob.findOne({ userId: req.user.id, jobId: job._id }).lean();
    res.status(200).json({
      success: true,
      data: {
        job: {
          ...job,
          descriptionText: stripHtml(job.descriptionText || ''),
          isSaved: saved?.state === 'saved',
          matchResult: saved?.matchResult || null
        }
      }
    });
  } catch (error) {
    next(error);
  }
}

async function saveJob(req, res, next) {
  try {
    await connectDB();
    const job = await Job.findById(req.params.jobId);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job listing not found.' });
    }

    const saved = await SavedJob.findOneAndUpdate(
      { userId: req.user.id, jobId: job._id },
      { $set: { state: 'saved', savedAt: new Date() } },
      { upsert: true, new: true }
    );

    res.status(200).json({ success: true, message: 'Job saved', data: { saved } });
  } catch (error) {
    next(error);
  }
}

async function unsaveJob(req, res, next) {
  try {
    await connectDB();
    await SavedJob.findOneAndDelete({ userId: req.user.id, jobId: req.params.jobId, state: 'saved' });
    res.status(200).json({ success: true, message: 'Job removed from saved list' });
  } catch (error) {
    next(error);
  }
}

async function dismissJob(req, res, next) {
  try {
    await connectDB();
    await SavedJob.findOneAndUpdate(
      { userId: req.user.id, jobId: req.params.jobId },
      { $set: { state: 'dismissed' } },
      { upsert: true }
    );
    res.status(200).json({ success: true, message: 'Job dismissed' });
  } catch (error) {
    next(error);
  }
}

async function importJobUrl(req, res, next) {
  try {
    const validated = importUrlSchema.parse(req.body);
    const safeUrl = await validateExternalUrl(validated.url);
    await connectDB();

    let fetchedTitle = validated.title;
    let fetchedDescription = validated.descriptionText;

    // Fetch public HTML only if no manual description was pasted (strict SSRF-guarded fetch, no redirect bypass)
    if (!fetchedDescription || !fetchedTitle) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const resp = await fetch(safeUrl, {
          redirect: 'manual',
          headers: { 'User-Agent': 'ResumindAI-JobImport/2.0' },
          signal: controller.signal
        });
        clearTimeout(timer);
        if (resp.ok) {
          const html = await resp.text();
          if (!fetchedTitle) {
            const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
            fetchedTitle = titleMatch ? titleMatch[1].trim().slice(0, 150) : 'Imported Role';
          }
          if (!fetchedDescription) {
            fetchedDescription = stripHtml(html).slice(0, 12000);
          }
        }
      } catch {
        // Fallback smoothly to user-provided title/description if target site blocks direct fetch (e.g. LinkedIn/Upwork)
      }
    }

    const title = fetchedTitle || 'Imported Role';
    const company = validated.company || new URL(safeUrl).hostname.replace(/^www\./, '');
    const descriptionText = fetchedDescription || `Manual URL import from ${safeUrl}`;

    const docPayload = {
      provider: 'manual-import',
      sourceJobId: `${req.user.id}::${safeUrl}`,
      title,
      company,
      location: validated.location || 'Unspecified',
      isRemote: validated.workplaceType === 'remote',
      workplaceType: validated.workplaceType,
      descriptionText,
      requiredSkills: extractSkillsFromText(descriptionText),
      applicationUrl: safeUrl,
      sourceListingUrl: safeUrl,
      retrievedAt: new Date().toISOString(),
      lastVerifiedAt: new Date().toISOString(),
      attributionText: `User Imported URL (${new URL(safeUrl).hostname})`,
      rawDataHash: hashJobRecord({ url: safeUrl, title, company }),
      importedByUserId: req.user.id
    };

    const job = await Job.findOneAndUpdate(
      { provider: docPayload.provider, sourceJobId: docPayload.sourceJobId },
      { $set: docPayload },
      { upsert: true, new: true }
    );

    await SavedJob.findOneAndUpdate(
      { userId: req.user.id, jobId: job._id },
      { $set: { state: 'saved', savedAt: new Date() } },
      { upsert: true }
    );

    res.status(201).json({
      success: true,
      message: 'Job imported and saved to your workspace',
      data: { job: { ...job.toObject(), isSaved: true } }
    });
  } catch (error) {
    next(error);
  }
}

async function importJobsCsv(req, res, next) {
  try {
    const validated = importCsvSchema.parse(req.body);
    await connectDB();

    const imported = [];
    for (const item of validated.items) {
      let safeUrl = 'https://example.com';
      if (item.applicationUrl) {
        safeUrl = await validateExternalUrl(item.applicationUrl, { resolveDns: false });
      }
      const sourceJobId = `${req.user.id}::csv::${hashJobRecord(item)}`;
      const doc = await Job.findOneAndUpdate(
        { provider: 'csv-import', sourceJobId },
        {
          $set: {
            provider: 'csv-import',
            sourceJobId,
            title: item.title,
            company: item.company,
            location: item.location,
            isRemote: item.workplaceType === 'remote',
            workplaceType: item.workplaceType,
            descriptionText: item.descriptionText,
            requiredSkills: extractSkillsFromText(item.descriptionText),
            applicationUrl: safeUrl,
            sourceListingUrl: safeUrl,
            retrievedAt: new Date().toISOString(),
            attributionText: 'Imported manually via CSV / Paste',
            rawDataHash: hashJobRecord(item),
            importedByUserId: req.user.id
          }
        },
        { upsert: true, new: true }
      );
      await SavedJob.findOneAndUpdate(
        { userId: req.user.id, jobId: doc._id },
        { $set: { state: 'saved', savedAt: new Date() } },
        { upsert: true }
      );
      imported.push({ ...doc.toObject(), isSaved: true });
    }

    res.status(201).json({
      success: true,
      message: `Imported ${imported.length} job listing(s)`,
      data: { jobs: imported }
    });
  } catch (error) {
    next(error);
  }
}

async function getProviderStatuses(req, res, next) {
  try {
    await connectDB();
    await ensureDefaultsSeeded();
    const providers = await ProviderConfig.find().sort({ providerId: 1 }).lean();
    res.status(200).json({ success: true, data: { providers } });
  } catch (error) {
    next(error);
  }
}

async function listBoards(req, res, next) {
  try {
    await connectDB();
    await ensureDefaultsSeeded();
    const boards = await CompanyJobBoard.find().sort({ companyName: 1 }).lean();
    res.status(200).json({ success: true, data: { boards } });
  } catch (error) {
    next(error);
  }
}

async function submitBoard(req, res, next) {
  try {
    const validated = boardSubmitSchema.parse(req.body);
    if (validated.careersPageUrl) {
      await validateExternalUrl(validated.careersPageUrl, { resolveDns: false });
    }
    await connectDB();

    const board = await CompanyJobBoard.findOneAndUpdate(
      { provider: validated.provider, boardIdentifier: validated.boardIdentifier },
      {
        $set: {
          ...validated,
          enabled: true,
          verificationStatus: 'verified',
          submittedByUserId: req.user.id
        }
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      success: true,
      message: 'Company ATS board registered',
      data: { board }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  searchJobs,
  listSavedJobs,
  getJobById,
  saveJob,
  unsaveJob,
  dismissJob,
  importJobUrl,
  importJobsCsv,
  getProviderStatuses,
  listBoards,
  submitBoard
};
