const {
  stripHtml,
  extractSkillsFromText,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');

const PROVIDER_ID = 'remotive';
const DISPLAY_NAME = 'Remotive';

function normalizeJob(raw) {
  if (!raw || !raw.title || !raw.company_name || !raw.url) return null;
  const descriptionText = stripHtml(raw.description || '');

  return {
    provider: PROVIDER_ID,
    sourceJobId: String(raw.id || raw.url),
    title: String(raw.title).trim(),
    company: String(raw.company_name).trim(),
    location: raw.candidate_required_location || 'Worldwide Remote',
    country: null,
    isRemote: true,
    workplaceType: 'remote',
    employmentType: raw.job_type || null,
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
    postedAt: raw.publication_date || null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: 'Source: Remotive (remotive.com)',
    rawDataHash: hashJobRecord({ id: raw.id, title: raw.title, company: raw.company_name })
  };
}

async function searchJobs(filters = {}) {
  const search = filters.query ? `?search=${encodeURIComponent(filters.query)}&limit=20` : '?limit=20';
  const data = await fetchJsonWithTimeout(`https://remotive.com/api/remote-jobs${search}`);
  const rawList = Array.isArray(data?.jobs) ? data.jobs : [];
  const jobs = rawList.map(normalizeJob).filter(Boolean);
  return { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, jobs };
}

async function healthCheck() {
  await fetchJsonWithTimeout('https://remotive.com/api/remote-jobs?limit=1');
  return { status: 'healthy' };
}

module.exports = { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, searchJobs, normalizeJob, healthCheck };
