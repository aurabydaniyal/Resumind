const CompanyJobBoard = require('../../../models/CompanyJobBoard');
const {
  stripHtml,
  extractSkillsFromText,
  detectWorkplaceType,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');

const PROVIDER_ID = 'ashby';
const DISPLAY_NAME = 'Ashby ATS Boards';

function normalizeJob(raw, board) {
  if (!raw || !raw.title || !(raw.applyUrl || raw.jobUrl)) return null;
  const descriptionText = stripHtml(raw.descriptionPlain || raw.descriptionHtml || '');
  const location = raw.location || null;

  const compSummary = raw.compensation?.summaryComponents?.[0] || null;

  return {
    provider: PROVIDER_ID,
    sourceJobId: `${board.boardIdentifier}::${raw.id || raw.jobUrl}`,
    title: String(raw.title).trim(),
    company: board.companyName,
    location,
    country: null,
    isRemote: Boolean(raw.isRemote),
    workplaceType: detectWorkplaceType(location || '', raw.title, descriptionText, Boolean(raw.isRemote)),
    employmentType: raw.employmentType || null,
    seniority: null,
    descriptionText,
    requiredSkills: extractSkillsFromText(descriptionText),
    preferredSkills: [],
    salaryMin: compSummary?.minValue || null,
    salaryMax: compSummary?.maxValue || null,
    salaryCurrency: compSummary?.currencyCode || null,
    salaryInterval: compSummary?.interval || null,
    applicationUrl: raw.applyUrl || raw.jobUrl,
    sourceListingUrl: raw.jobUrl || raw.applyUrl,
    postedAt: raw.publishedAt || null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: `${board.companyName} Careers via Ashby`,
    rawDataHash: hashJobRecord({ id: raw.id, board: board.boardIdentifier, title: raw.title })
  };
}

async function searchJobs() {
  const boards = await CompanyJobBoard.find({
    provider: PROVIDER_ID,
    enabled: true
  }).limit(6);

  if (boards.length === 0) {
    return {
      providerId: PROVIDER_ID,
      displayName: DISPLAY_NAME,
      jobs: [],
      note: 'No Ashby company boards enabled.'
    };
  }

  const results = await Promise.allSettled(
    boards.map(async (board) => {
      const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board.boardIdentifier)}?includeCompensation=true`;
      const data = await fetchJsonWithTimeout(url, {}, 7000);
      board.lastCheckedAt = new Date();
      board.lastSuccessfulSyncAt = new Date();
      board.save().catch(() => {});
      const rawJobs = Array.isArray(data?.jobs) ? data.jobs.filter((j) => j.isListed !== false).slice(0, 12) : [];
      return rawJobs.map((j) => normalizeJob(j, board)).filter(Boolean);
    })
  );

  const jobs = results
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value);

  return { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, jobs };
}

async function healthCheck() {
  const count = await CompanyJobBoard.countDocuments({ provider: PROVIDER_ID, enabled: true });
  return { status: count > 0 ? 'healthy' : 'degraded', configuredBoards: count };
}

module.exports = { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, searchJobs, normalizeJob, healthCheck };
