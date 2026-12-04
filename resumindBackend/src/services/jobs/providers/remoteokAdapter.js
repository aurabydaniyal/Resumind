const {
  stripHtml,
  extractSkillsFromText,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');

const PROVIDER_ID = 'remoteok';
const DISPLAY_NAME = 'RemoteOK';

function normalizeJob(raw) {
  if (!raw || !raw.position || !raw.company || !(raw.apply_url || raw.url)) return null;
  const descriptionText = stripHtml(raw.description || '');
  const applicationUrl = raw.apply_url || raw.url;
  const sourceListingUrl = raw.url || applicationUrl;

  return {
    provider: PROVIDER_ID,
    sourceJobId: String(raw.id || raw.slug || sourceListingUrl),
    title: String(raw.position).trim(),
    company: String(raw.company).trim(),
    location: raw.location ? String(raw.location).trim() : 'Worldwide Remote',
    country: null,
    isRemote: true,
    workplaceType: 'remote',
    employmentType: 'Full-time',
    seniority: null,
    descriptionText,
    requiredSkills: extractSkillsFromText(descriptionText, raw.tags || []),
    preferredSkills: [],
    salaryMin: typeof raw.salary_min === 'number' && raw.salary_min > 0 ? raw.salary_min : null,
    salaryMax: typeof raw.salary_max === 'number' && raw.salary_max > 0 ? raw.salary_max : null,
    salaryCurrency: 'USD',
    salaryInterval: 'yearly',
    applicationUrl,
    sourceListingUrl,
    postedAt: raw.date || null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: 'Listed via RemoteOK (remoteok.com)',
    rawDataHash: hashJobRecord({ id: raw.id, position: raw.position, company: raw.company })
  };
}

async function searchJobs(filters = {}) {
  const data = await fetchJsonWithTimeout('https://remoteok.com/api');
  // Element 0 in RemoteOK API is legal/metadata object
  const rawList = Array.isArray(data) ? data.slice(1, 35) : [];
  const jobs = rawList.map(normalizeJob).filter(Boolean);
  return { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, jobs };
}

async function healthCheck() {
  await fetchJsonWithTimeout('https://remoteok.com/api');
  return { status: 'healthy' };
}

module.exports = { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, searchJobs, normalizeJob, healthCheck };
