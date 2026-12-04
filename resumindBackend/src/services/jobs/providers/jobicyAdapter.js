const {
  stripHtml,
  extractSkillsFromText,
  hashJobRecord,
  fetchJsonWithTimeout
} = require('../normalizeUtils');

const PROVIDER_ID = 'jobicy';
const DISPLAY_NAME = 'Jobicy';

function normalizeJob(raw) {
  if (!raw || !raw.jobTitle || !raw.companyName || !raw.url) return null;
  const descriptionText = stripHtml(raw.jobDescription || raw.jobExcerpt || '');

  return {
    provider: PROVIDER_ID,
    sourceJobId: String(raw.id || raw.url),
    title: String(raw.jobTitle).trim(),
    company: String(raw.companyName).trim(),
    location: raw.jobGeo || 'Worldwide Remote',
    country: raw.jobGeo || null,
    isRemote: true,
    workplaceType: 'remote',
    employmentType: Array.isArray(raw.jobType) ? raw.jobType[0] : raw.jobType || 'Full-time',
    seniority: raw.jobLevel || null,
    descriptionText,
    requiredSkills: extractSkillsFromText(descriptionText, raw.jobIndustry || []),
    preferredSkills: [],
    salaryMin: typeof raw.annualSalaryMin === 'number' ? raw.annualSalaryMin : null,
    salaryMax: typeof raw.annualSalaryMax === 'number' ? raw.annualSalaryMax : null,
    salaryCurrency: raw.salaryCurrency || null,
    salaryInterval: 'yearly',
    applicationUrl: raw.url,
    sourceListingUrl: raw.url,
    postedAt: raw.pubDate || null,
    retrievedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
    attributionText: 'Listed via Jobicy (jobicy.com)',
    rawDataHash: hashJobRecord({ id: raw.id, title: raw.jobTitle, company: raw.companyName })
  };
}

async function searchJobs(filters = {}) {
  const count = Math.min(25, Number(filters.limit) || 20);
  const tagParam = filters.query ? `&tag=${encodeURIComponent(filters.query.split(/\s+/)[0])}` : '';
  const url = `https://jobicy.com/api/v2/remote-jobs?count=${count}${tagParam}`;

  const data = await fetchJsonWithTimeout(url);
  const rawList = Array.isArray(data?.jobs) ? data.jobs : [];
  const jobs = rawList.map(normalizeJob).filter(Boolean);
  return { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, jobs };
}

async function healthCheck() {
  await fetchJsonWithTimeout('https://jobicy.com/api/v2/remote-jobs?count=1');
  return { status: 'healthy' };
}

module.exports = { providerId: PROVIDER_ID, displayName: DISPLAY_NAME, searchJobs, normalizeJob, healthCheck };
