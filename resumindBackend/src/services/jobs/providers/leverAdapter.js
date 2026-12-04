const CompanyJobBoard = require('../../../models/CompanyJobBoard');
const {
  stripHtml,
  extractSkillsFromText,
  detectWorkplaceType,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');

const PROVIDER_ID = 'lever';
const DISPLAY_NAME = 'Lever ATS Boards';

function normalizeJob(raw, board) {
  if (!raw || !raw.text || !(raw.hostedUrl || raw.applyUrl)) return null;
  const descriptionText = stripHtml(raw.descriptionPlain || raw.description || '');
  const location = raw.categories?.location || null;

  return {
    provider: PROVIDER_ID,
    sourceJobId: `${board.boardIdentifier}::${raw.id}`,
    title: String(raw.text).trim(),
    company: board.companyName,
    location,
    country: null,
    isRemote: raw.workplaceType === 'remote' || (location || '').toLowerCase().includes('remote'),
    workplaceType: detectWorkplaceType(location || '', raw.text, descriptionText, raw.workplaceType === 'remote'),
    employmentType: raw.categories?.commitment || null,
    seniority: null,
    descriptionText,
    requiredSkills: extractSkillsFromText(descriptionText),
    preferredSkills: [],
    salaryMin: raw.salaryRange?.min || null,
    salaryMax: raw.salaryRange?.max || null,
    salaryCurrency: raw.salaryRange?.currency || null,
    salaryInterval: raw.salaryRange?.interval || null,
    applicationUrl: raw.applyUrl || raw.hostedUrl,
    sourceListingUrl: raw.hostedUrl || raw.applyUrl,
    postedAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: `${board.companyName} Careers via Lever`,
    rawDataHash: hashJobRecord({ id: raw.id, board: board.boardIdentifier, title: raw.text })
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
      note: 'No Lever company boards configured yet.'
    };
  }

  const results = await Promise.allSettled(
    boards.map(async (board) => {
      const url = `https://api.lever.co/v0/postings/${encodeURIComponent(board.boardIdentifier)}?mode=json`;
      const data = await fetchJsonWithTimeout(url, {}, 7000);
      board.lastCheckedAt = new Date();
      board.lastSuccessfulSyncAt = new Date();
      board.save().catch(() => {});
      const rawJobs = Array.isArray(data) ? data.slice(0, 12) : [];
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
