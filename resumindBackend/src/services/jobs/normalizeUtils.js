const crypto = require('crypto');

const KNOWN_SKILLS = [
  'javascript', 'typescript', 'python', 'java', 'go', 'golang', 'rust', 'c++', 'c#', 'php', 'ruby',
  'react', 'next.js', 'nextjs', 'vue', 'angular', 'node.js', 'nodejs', 'express', 'nestjs', 'django', 'flask', 'fastapi',
  'mongodb', 'postgresql', 'mysql', 'redis', 'graphql', 'rest', 'docker', 'kubernetes', 'aws', 'gcp', 'azure',
  'terraform', 'ci/cd', 'git', 'linux', 'tailwind', 'flutter', 'dart', 'react native', 'swift', 'kotlin',
  'machine learning', 'ai', 'llm', 'langchain', 'sql', 'nosql', 'microservices', 'figma', 'product management'
];

const NAMED_ENTITIES = {
  lt: '<',
  gt: '>',
  amp: '&',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  mdash: ' — ',
  ndash: ' – ',
  hellip: '...',
  bull: '•',
  middot: '•',
  copy: '©',
  reg: '®'
};

function decodeHtmlEntitiesOnce(input) {
  return input
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&([a-zA-Z]+);/g, (match, name) => {
      const lower = name.toLowerCase();
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)
        ? NAMED_ENTITIES[lower]
        : match;
    });
}

function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';

  // Pass 1: decode HTML entities (Greenhouse and several feeds return entity-escaped HTML like &lt;p&gt;)
  let text = decodeHtmlEntitiesOnce(decodeHtmlEntitiesOnce(html));

  // Pass 2: remove script/style blocks & convert block/list tags into clean line breaks and bullets
  text = text
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|section|article|tr|h[1-6]|ul|ol)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]*>/g, ' ');

  // Pass 3: decode any entities revealed after tag removal and strip any stray angle-bracket tags
  text = decodeHtmlEntitiesOnce(text).replace(/<[^>]*>/g, ' ');

  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t\u00A0]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractSkillsFromText(text = '', tags = []) {
  const found = new Set(
    (Array.isArray(tags) ? tags : [])
      .map((t) => String(t).trim())
      .filter((t) => t.length > 1 && t.length <= 35)
  );
  const lower = (text || '').toLowerCase();
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(lower)) {
      found.add(skill.length <= 3 ? skill.toUpperCase() : skill.replace(/\b\w/g, (c) => c.toUpperCase()));
    }
  }
  return Array.from(found).slice(0, 15);
}

function detectWorkplaceType(location = '', title = '', description = '', isRemoteFlag = null) {
  const combined = `${location} ${title}`.toLowerCase();
  if (combined.includes('hybrid')) return 'hybrid';
  if (isRemoteFlag === true || combined.includes('remote') || combined.includes('anywhere') || combined.includes('worldwide')) {
    return 'remote';
  }
  if (combined.includes('on-site') || combined.includes('onsite') || combined.includes('in-office')) {
    return 'onsite';
  }
  if (isRemoteFlag === false && location && location.trim().length > 0) return 'onsite';
  if ((description || '').toLowerCase().includes('fully remote')) return 'remote';
  return isRemoteFlag === true ? 'remote' : 'unknown';
}

function hashJobRecord(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex').slice(0, 32);
}

function canonicalUrl(url = '') {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`.toLowerCase().replace(/\/+$/, '');
  } catch {
    return String(url).trim().toLowerCase();
  }
}

function deduplicateJobs(jobs = []) {
  const seenProviderIds = new Set();
  const seenUrls = new Set();
  const seenSignatures = new Set();
  const result = [];

  for (const job of jobs) {
    if (!job || !job.title || !job.company || !job.applicationUrl) continue;

    const pidKey = `${job.provider}::${job.sourceJobId}`;
    const urlKey = canonicalUrl(job.applicationUrl);
    const sigKey = `${job.company.trim().toLowerCase()}::${job.title.trim().toLowerCase()}::${(job.location || '').trim().toLowerCase()}`;

    if (seenProviderIds.has(pidKey) || seenUrls.has(urlKey) || seenSignatures.has(sigKey)) {
      continue;
    }

    seenProviderIds.add(pidKey);
    if (urlKey) seenUrls.add(urlKey);
    seenSignatures.add(sigKey);
    result.push(job);
  }

  return result;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ResumindAI-JobAssistant/2.0',
        ...(options.headers || {})
      },
      signal: controller.signal
    });
    if (!res.ok) {
      const err = new Error(`Provider HTTP ${res.status}`);
      err.statusCode = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  stripHtml,
  extractSkillsFromText,
  detectWorkplaceType,
  hashJobRecord,
  deduplicateJobs,
  fetchJsonWithTimeout
};
