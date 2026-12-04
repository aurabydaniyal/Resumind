const {
  stripHtml,
  extractSkillsFromText,
  detectWorkplaceType,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');
const { config } = require('../../../config/env');

const PROVIDER_ID = 'himalayas';
const DISPLAY_NAME = 'Himalayas';

function normalizeJob(raw) {
  if (!raw || !raw.title || !(raw.applicationLink || raw.guid)) return null;
  const descriptionText = stripHtml(raw.description || raw.excerpt || '');
  const locationRestrictions = Array.isArray(raw.locationRestrictions) && raw.locationRestrictions.length > 0
    ? raw.locationRestrictions.join(', ')
    : 'Worldwide Remote';
  const applicationUrl = raw.applicationLink || raw.guid;
  const sourceListingUrl = raw.guid || applicationUrl;

  return {
    provider: PROVIDER_ID,
    sourceJobId: String(raw.guid || raw.id || applicationUrl),
    title: String(raw.title).trim(),
    company: String(raw.companyName || 'Company on Himalayas').trim(),
    location: locationRestrictions,
    country: Array.isArray(raw.locationRestrictions) ? raw.locationRestrictions[0] || null : null,
    isRemote: true,
    workplaceType: 'remote',
    employmentType: raw.employmentType || 'Full-time',
    seniority: Array.isArray(raw.seniority) ? raw.seniority.join(', ') : null,
    descriptionText,
    requiredSkills: extractSkillsFromText(descriptionText, raw.categories || []),
    preferredSkills: [],
    salaryMin: typeof raw.minSalary === 'number' ? raw.minSalary : null,
    salaryMax: typeof raw.maxSalary === 'number' ? raw.maxSalary : null,
    salaryCurrency: raw.currency || null,
    salaryInterval: raw.salaryInterval || 'yearly',
    applicationUrl,
    sourceListingUrl,
    postedAt: raw.pubDate ? new Date(raw.pubDate * 1000).toISOString() : null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: 'Listed via Himalayas (himalayas.app)',
    rawDataHash: hashJobRecord({ id: raw.guid || raw.id, title: raw.title, company: raw.companyName })
  };
}

async function searchJobs(filters = {}) {
  const limit = Math.min(25, Number(filters.limit) || 20);
  const url = `https://himalayas.app/jobs/api?limit=${limit}&offset=0`;
  const headers = {};
  if (config.HIMALAYAS_API_KEY) {
    headers.Authorization = `Bearer ${config.HIMALAYAS_API_KEY}`;
  }

  const data = await fetchJsonWithTimeout(url, { headers });
  const rawList = Array.isArray(data?.jobs) ? data.jobs : [];
  const jobs = rawList.map(normalizeJob).filter(Boolean);
  return { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, jobs };
}

async function healthCheck() {
  await fetchJsonWithTimeout('https://himalayas.app/jobs/api?limit=1&offset=0');
  return { status: 'healthy' };
}

module.exports = { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, searchJobs, normalizeJob, healthCheck };
