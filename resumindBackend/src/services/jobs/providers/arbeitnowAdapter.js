const {
  stripHtml,
  extractSkillsFromText,
  detectWorkplaceType,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');

const PROVIDER_ID = 'arbeitnow';
const DISPLAY_NAME = 'Arbeitnow';

function normalizeJob(raw) {
  if (!raw || !raw.title || !raw.company_name || !raw.url) return null;
  const descriptionText = stripHtml(raw.description || '');
  const workplaceType = detectWorkplaceType(raw.location || '', raw.title, descriptionText, raw.remote);

  return {
    provider: PROVIDER_ID,
    sourceJobId: String(raw.slug || raw.url),
    title: String(raw.title).trim(),
    company: String(raw.company_name).trim(),
    location: raw.location || (raw.remote ? 'Remote (Europe)' : 'Europe'),
    country: 'Europe / Germany',
    isRemote: Boolean(raw.remote),
    workplaceType,
    employmentType: Array.isArray(raw.job_types) ? raw.job_types.join(', ') : null,
    seniority: null,
    descriptionText,
    requiredSkills: extractSkillsFromText(descriptionText, raw.tags || []),
    preferredSkills: [],
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: null,
    salaryInterval: null,
    applicationUrl: raw.url,
    sourceListingUrl: raw.url,
    postedAt: raw.created_at ? new Date(raw.created_at * 1000).toISOString() : null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: 'Listed via Arbeitnow (arbeitnow.com — Europe/Germany focus)',
    rawDataHash: hashJobRecord({ slug: raw.slug, title: raw.title, company: raw.company_name })
  };
}

async function searchJobs() {
  const data = await fetchJsonWithTimeout('https://www.arbeitnow.com/api/job-board-api?page=1');
  const rawList = Array.isArray(data?.data) ? data.data.slice(0, 30) : [];
  const jobs = rawList.map(normalizeJob).filter(Boolean);
  return { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, jobs };
}

async function healthCheck() {
  await fetchJsonWithTimeout('https://www.arbeitnow.com/api/job-board-api?page=1');
  return { status: 'healthy' };
}

module.exports = { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, searchJobs, normalizeJob, healthCheck };
