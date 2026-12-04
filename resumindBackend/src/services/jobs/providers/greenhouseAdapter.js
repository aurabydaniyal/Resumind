const CompanyJobBoard = require('../../../models/CompanyJobBoard');
const {
  stripHtml,
  extractSkillsFromText,
  detectWorkplaceType,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');

const PROVIDER_ID = 'greenhouse';
const DISPLAY_NAME = 'Greenhouse ATS Boards';

function normalizeJob(raw, board) {
  if (!raw || !raw.title || !raw.absolute_url) return null;
  const descriptionText = stripHtml(raw.content || '');
  const location = raw.location?.name || null;

  return {
    provider: PROVIDER_ID,
    sourceJobId: `${board.boardIdentifier}::${raw.id}`,
    title: String(raw.title).trim(),
    company: board.companyName,
    location,
    country: null,
    isRemote: location ? location.toLowerCase().includes('remote') : null,
    workplaceType: detectWorkplaceType(location || '', raw.title, descriptionText),
    employmentType: null,
    seniority: null,
    descriptionText,
    requiredSkills: extractSkillsFromText(descriptionText),
    preferredSkills: [],
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: null,
    salaryInterval: null,
    applicationUrl: raw.absolute_url,
    sourceListingUrl: raw.absolute_url,
    postedAt: raw.updated_at || null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: `${board.companyName} Careers via Greenhouse`,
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
      note: 'No Greenhouse company boards enabled.'
    };
  }

  const results = await Promise.allSettled(
    boards.map(async (board) => {
      const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board.boardIdentifier)}/jobs?content=true`;
      const data = await fetchJsonWithTimeout(url, {}, 7000);
      board.lastCheckedAt = new Date();
      board.lastSuccessfulSyncAt = new Date();
      board.save().catch(() => {});
      const rawJobs = Array.isArray(data?.jobs) ? data.jobs.slice(0, 12) : [];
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
