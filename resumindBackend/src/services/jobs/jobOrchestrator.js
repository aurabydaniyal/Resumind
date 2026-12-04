const Job = require('../../models/Job');
const ProviderConfig = require('../../models/ProviderConfig');
const CompanyJobBoard = require('../../models/CompanyJobBoard');
const { deduplicateJobs } = require('./normalizeUtils');

const himalayasAdapter = require('./providers/himalayasAdapter');
const remoteokAdapter = require('./providers/remoteokAdapter');
const jobicyAdapter = require('./providers/jobicyAdapter');
const arbeitnowAdapter = require('./providers/arbeitnowAdapter');
const greenhouseAdapter = require('./providers/greenhouseAdapter');
const leverAdapter = require('./providers/leverAdapter');
const ashbyAdapter = require('./providers/ashbyAdapter');
const remotiveAdapter = require('./providers/remotiveAdapter');

const ADAPTERS = [
  himalayasAdapter,
  remoteokAdapter,
  jobicyAdapter,
  arbeitnowAdapter,
  greenhouseAdapter,
  leverAdapter,
  ashbyAdapter,
  remotiveAdapter
];

const DEFAULT_PROVIDER_SEED = [
  {
    providerId: 'himalayas',
    displayName: 'Himalayas',
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: 'Public API; optional API key for higher limits.'
  },
  {
    providerId: 'remoteok',
    displayName: 'RemoteOK',
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: 'Public JSON feed with direct RemoteOK attribution.'
  },
  {
    providerId: 'jobicy',
    displayName: 'Jobicy',
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: 'Public listings endpoint; direct commercial ATS feature disabled by default.'
  },
  {
    providerId: 'arbeitnow',
    displayName: 'Arbeitnow',
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: 'Public paginated API (Europe/Germany focus with attribution).'
  },
  {
    providerId: 'greenhouse',
    displayName: 'Greenhouse ATS Boards',
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: 'Public company-specific board tokens.'
  },
  {
    providerId: 'lever',
    displayName: 'Lever ATS Boards',
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: 'Public company-specific Lever postings identifiers.'
  },
  {
    providerId: 'ashby',
    displayName: 'Ashby ATS Boards',
    enabled: true,
    requiresApiKey: false,
    commercialTermsNote: 'Public company-specific Ashby job-board names.'
  },
  {
    providerId: 'remotive',
    displayName: 'Remotive',
    enabled: false,
    requiresApiKey: false,
    healthStatus: 'disabled',
    commercialTermsNote:
      'Disabled by default per SRS §7.4 pending commercial redistribution terms review. Enable in Admin only after approval.'
  }
];

const DEFAULT_COMPANY_BOARDS = [
  {
    companyName: 'Stripe',
    provider: 'greenhouse',
    boardIdentifier: 'stripe',
    careersPageUrl: 'https://stripe.com/jobs',
    region: 'Global',
    enabled: true,
    verificationStatus: 'verified'
  },
  {
    companyName: 'Figma',
    provider: 'greenhouse',
    boardIdentifier: 'figma',
    careersPageUrl: 'https://www.figma.com/careers',
    region: 'Global',
    enabled: true,
    verificationStatus: 'verified'
  },
  {
    companyName: 'Vercel',
    provider: 'greenhouse',
    boardIdentifier: 'vercel',
    careersPageUrl: 'https://vercel.com/careers',
    region: 'Global',
    enabled: true,
    verificationStatus: 'verified'
  },
  {
    companyName: 'Linear',
    provider: 'ashby',
    boardIdentifier: 'linear',
    careersPageUrl: 'https://linear.app/careers',
    region: 'Global',
    enabled: true,
    verificationStatus: 'verified'
  }
];

// Simple in-memory cache & circuit breaker (per warm runtime)
const searchCache = new Map();
const CACHE_TTL_MS = 3 * 60 * 1000;
const circuitState = new Map(); // providerId -> { failures, openUntil }

async function ensureDefaultsSeeded() {
  const existingCount = await ProviderConfig.countDocuments();
  if (existingCount === 0) {
    await ProviderConfig.insertMany(DEFAULT_PROVIDER_SEED, { ordered: false }).catch(() => {});
  }
  const boardCount = await CompanyJobBoard.countDocuments();
  if (boardCount === 0) {
    await CompanyJobBoard.insertMany(DEFAULT_COMPANY_BOARDS, { ordered: false }).catch(() => {});
  }
}

function matchesSearchFilters(job, filters = {}) {
  const query = (filters.query || '').trim().toLowerCase();
  const location = (filters.location || '').trim().toLowerCase();
  const workplaceType = (filters.workplaceType || 'all').trim().toLowerCase();
  const provider = (filters.provider || 'all').trim().toLowerCase();

  if (provider !== 'all' && job.provider.toLowerCase() !== provider) {
    return false;
  }

  if (workplaceType !== 'all' && job.workplaceType !== workplaceType) {
    return false;
  }

  if (location) {
    const hayLoc = `${job.location || ''} ${job.country || ''}`.toLowerCase();
    if (!hayLoc.includes(location) && !(workplaceType === 'remote' || (job.isRemote && location.includes('remote')))) {
      return false;
    }
  }

  if (query) {
    const terms = query.split(/\s+/).filter(Boolean);
    const haystack = `${job.title} ${job.company} ${job.descriptionText || ''} ${(job.requiredSkills || []).join(' ')}`.toLowerCase();
    // Require at least one significant term or all short terms
    const matchedTerms = terms.filter((t) => haystack.includes(t));
    if (matchedTerms.length === 0) return false;
  }

  return true;
}

async function searchAllProviders(filters = {}) {
  const started = Date.now();
  await ensureDefaultsSeeded();

  const configs = await ProviderConfig.find().lean();
  const configMap = new Map(configs.map((c) => [c.providerId, c]));

  const requestedProvider = (filters.provider || 'all').toLowerCase();
  const activeAdapters = ADAPTERS.filter((adapter) => {
    const cfg = configMap.get(adapter.providerId);
    const enabled = cfg ? cfg.enabled : adapter.providerId !== 'remotive';
    if (!enabled) return false;
    if (requestedProvider !== 'all' && adapter.providerId !== requestedProvider) return false;
    return true;
  });

  const providerStatuses = [];
  const collectedJobs = [];

  await Promise.allSettled(
    activeAdapters.map(async (adapter) => {
      const cb = circuitState.get(adapter.providerId);
      if (cb && cb.openUntil && Date.now() < cb.openUntil) {
        providerStatuses.push({
          providerId: adapter.providerId,
          displayName: adapter.displayName,
          status: 'degraded',
          count: 0,
          message: 'Temporarily paused after repeated errors; retrying shortly.'
        });
        return;
      }

      const cacheKey = `${adapter.providerId}::${(filters.query || '').toLowerCase()}`;
      const cached = searchCache.get(cacheKey);
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        collectedJobs.push(...cached.jobs);
        providerStatuses.push({
          providerId: adapter.providerId,
          displayName: adapter.displayName,
          status: 'healthy',
          count: cached.jobs.length,
          cached: true
        });
        return;
      }

      try {
        const res = await adapter.searchJobs(filters);
        const jobs = res.jobs || [];
        searchCache.set(cacheKey, { ts: Date.now(), jobs });
        circuitState.delete(adapter.providerId);

        collectedJobs.push(...jobs);
        providerStatuses.push({
          providerId: adapter.providerId,
          displayName: adapter.displayName,
          status: 'healthy',
          count: jobs.length,
          note: res.note || null
        });

        ProviderConfig.updateOne(
          { providerId: adapter.providerId },
          {
            $set: { healthStatus: 'healthy', lastSuccessfulSyncAt: new Date(), lastError: null },
            $inc: { requestCount: 1 }
          }
        ).catch(() => {});
      } catch (err) {
        const prev = circuitState.get(adapter.providerId) || { failures: 0, openUntil: 0 };
        const failures = prev.failures + 1;
        circuitState.set(adapter.providerId, {
          failures,
          openUntil: failures >= 3 ? Date.now() + 2 * 60 * 1000 : 0
        });

        providerStatuses.push({
          providerId: adapter.providerId,
          displayName: adapter.displayName,
          status: 'error',
          count: 0,
          message: err.message || 'Provider temporarily unreachable'
        });

        ProviderConfig.updateOne(
          { providerId: adapter.providerId },
          {
            $set: { healthStatus: 'degraded', lastError: err.message || 'Fetch error' },
            $inc: { requestCount: 1 }
          }
        ).catch(() => {});
      }
    })
  );

  // Also include disabled providers in status summary cleanly
  for (const cfg of configs) {
    if (!cfg.enabled) {
      providerStatuses.push({
        providerId: cfg.providerId,
        displayName: cfg.displayName,
        status: 'disabled',
        count: 0,
        message: cfg.commercialTermsNote || 'Disabled by administrator'
      });
    }
  }

  const filtered = collectedJobs.filter((j) => matchesSearchFilters(j, filters));
  const deduplicated = deduplicateJobs(filtered);

  // Upsert normalized jobs into MongoDB so users can save, match, and inspect them by _id
  if (deduplicated.length > 0) {
    const bulkOps = deduplicated.slice(0, 80).map((job) => ({
      updateOne: {
        filter: { provider: job.provider, sourceJobId: job.sourceJobId },
        update: { $set: job },
        upsert: true
      }
    }));
    await Job.bulkWrite(bulkOps, { ordered: false }).catch(() => {});
  }

  // Re-fetch persisted IDs cleanly for frontend linking
  const persistedJobs = await Job.find({
    $or: deduplicated.slice(0, 60).map((j) => ({ provider: j.provider, sourceJobId: j.sourceJobId }))
  })
    .limit(60)
    .lean();

  const durationMs = Date.now() - started;

  return {
    jobs: persistedJobs.length > 0 ? persistedJobs : deduplicated.slice(0, 60),
    providerStatuses,
    total: persistedJobs.length || deduplicated.length,
    durationMs
  };
}

module.exports = {
  ADAPTERS,
  ensureDefaultsSeeded,
  searchAllProviders
};
