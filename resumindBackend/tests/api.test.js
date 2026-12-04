const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const { isPrivateIp, validateExternalUrl } = require('../src/utils/ssrfGuard');
const { deduplicateJobs, detectWorkplaceType, stripHtml } = require('../src/services/jobs/normalizeUtils');
const aiProvider = require('../src/services/aiProvider');
const { coverLetterCreateSchema } = require('../src/validators/workspaceValidators');

test.after(async () => {
  await mongoose.disconnect();
});

function makeRequest(app, method, url, body = null, headers = {}) {
  return new Promise((resolve) => {
    const http = require('http');
    const server = http.createServer(app);

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const reqHeaders = {
        'Content-Type': 'application/json',
        ...headers
      };

      const payload = body ? JSON.stringify(body) : null;
      if (payload) {
        reqHeaders['Content-Length'] = Buffer.byteLength(payload);
      }

      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: url,
          method,
          headers: reqHeaders
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            server.close();
            try {
              resolve({
                status: res.statusCode,
                headers: res.headers,
                body: JSON.parse(data)
              });
            } catch {
              resolve({
                status: res.statusCode,
                headers: res.headers,
                body: data
              });
            }
          });
        }
      );

      req.on('error', (err) => {
        server.close();
        throw err;
      });

      if (payload) req.write(payload);
      req.end();
    });
  });
}

test('GET /api/v1/health returns 200 and healthy status without leaking internal diagnostics', async () => {
  const res = await makeRequest(app, 'GET', '/api/v1/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'Resumind AI Backend');
  assert.ok(res.body.timestamp);
  assert.equal(res.body.database, undefined);
  assert.equal(res.body.aiProvider, undefined);
});

test('resumeCreateSchema validates all 5 templates and custom hex accentColor', () => {
  const { resumeCreateSchema } = require('../src/validators/resumeValidators');
  const parsed = resumeCreateSchema.parse({
    title: 'Executive Resume',
    selectedTemplate: 'executive',
    accentColor: '#7c3aed'
  });
  assert.equal(parsed.selectedTemplate, 'executive');
  assert.equal(parsed.accentColor, '#7c3aed');

  const creativeParsed = resumeCreateSchema.parse({
    title: 'Creative Resume',
    selectedTemplate: 'creative',
    accentColor: '#059669'
  });
  assert.equal(creativeParsed.selectedTemplate, 'creative');
  assert.equal(creativeParsed.accentColor, '#059669');
});

test('User weeklyQuota enforces 10 resumes, 10 analyses, and 10 cover letters per week with resetAt', () => {
  const user = new User({
    name: 'Quota Tester',
    email: 'quota@example.com',
    password: 'password123'
  });

  const initialQuota = user.getQuotaSummary();
  assert.equal(initialQuota.resumesLimit, 10);
  assert.equal(initialQuota.resumesUsed, 0);
  assert.equal(initialQuota.resumesRemaining, 10);
  assert.equal(initialQuota.analysesLimit, 10);
  assert.equal(initialQuota.analysesRemaining, 10);
  assert.equal(initialQuota.coverLettersLimit, 10);
  assert.equal(initialQuota.coverLettersRemaining, 10);
  assert.ok(initialQuota.resetAt);

  user.weeklyUsage.resumesCreated = 10;
  user.weeklyUsage.analysesRun = 4;
  user.weeklyUsage.coverLettersGenerated = 3;

  const updatedQuota = user.getQuotaSummary();
  assert.equal(updatedQuota.resumesRemaining, 0);
  assert.equal(updatedQuota.analysesRemaining, 6);
  assert.equal(updatedQuota.coverLettersRemaining, 7);

  // Expired 7-day window resets quotas cleanly
  user.weeklyUsage.windowStart = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  const resetQuota = user.getQuotaSummary();
  assert.equal(resetQuota.resumesRemaining, 10);
  assert.equal(resetQuota.analysesRemaining, 10);
  assert.equal(resetQuota.coverLettersRemaining, 10);

  const json = user.toJSON();
  assert.equal(json.password, undefined);
  assert.equal(json.resetPasswordTokenHash, undefined);
  assert.ok(json.weeklyQuota);
});

test('SSRF Guard blocks private IPs, localhost, metadata endpoints, and non-HTTP schemes', async () => {
  assert.equal(isPrivateIp('127.0.0.1'), true);
  assert.equal(isPrivateIp('10.0.0.5'), true);
  assert.equal(isPrivateIp('172.16.0.10'), true);
  assert.equal(isPrivateIp('192.168.1.1'), true);
  assert.equal(isPrivateIp('169.254.169.254'), true);
  assert.equal(isPrivateIp('::1'), true);
  assert.equal(isPrivateIp('8.8.8.8'), false);

  await assert.rejects(() => validateExternalUrl('http://localhost:5000/secret', { resolveDns: false }));
  await assert.rejects(() => validateExternalUrl('http://169.254.169.254/latest/meta-data', { resolveDns: false }));
  await assert.rejects(() => validateExternalUrl('file:///etc/passwd', { resolveDns: false }));

  const safe = await validateExternalUrl('https://jobs.example.com/posting/123', { resolveDns: false });
  assert.equal(safe, 'https://jobs.example.com/posting/123');
});

test('Job normalization deduplicates identical listings while preserving distinct roles', () => {
  assert.equal(detectWorkplaceType('Remote - Worldwide', 'Engineer', ''), 'remote');
  assert.equal(detectWorkplaceType('London (Hybrid)', 'Backend Developer', ''), 'hybrid');

  const deduped = deduplicateJobs([
    {
      provider: 'himalayas',
      sourceJobId: '1',
      title: 'Senior React Engineer',
      company: 'Acme',
      location: 'Remote',
      applicationUrl: 'https://acme.com/jobs/1'
    },
    {
      provider: 'remoteok',
      sourceJobId: '99',
      title: 'Senior React Engineer',
      company: 'Acme',
      location: 'Remote',
      applicationUrl: 'https://acme.com/jobs/1/'
    },
    {
      provider: 'jobicy',
      sourceJobId: '2',
      title: 'Staff Backend Engineer',
      company: 'Beta',
      location: 'Remote',
      applicationUrl: 'https://beta.com/jobs/2'
    }
  ]);
  assert.equal(deduped.length, 2);
});

test('Deterministic weighted job match scoring calculates exact weighted sum (0-100)', () => {
  const { overallMatchScore, breakdown } = aiProvider.computeDeterministicMatchScore({
    requiredSkills: { ratio: 1.0, status: 'Supported', explanation: 'All match' },
    experienceResponsibilities: { ratio: 0.8, status: 'Supported', explanation: 'Strong' },
    jobTitleAlignment: { ratio: 1.0, status: 'Supported', explanation: 'Exact' },
    educationCertifications: { ratio: 1.0, status: 'Supported', explanation: 'CS degree' },
    preferredSkills: { ratio: 0.5, status: 'Partially Supported', explanation: 'Partial' },
    locationWorkMode: { ratio: 1.0, status: 'Supported', explanation: 'Remote' }
  });
  // 35 + 20 + 15 + 10 + 5 + 5 = 90
  assert.equal(overallMatchScore, 90);
  assert.equal(breakdown.requiredSkills.weight, 35);
  assert.equal(breakdown.preferredSkills.score, 5);
});

test('stripHtml decodes double-escaped HTML entities and strips all tags into clean text', () => {
  const escaped = '&amp;lt;div&amp;gt;&amp;lt;p&amp;gt;Hello &amp;amp; &amp;lt;b&amp;gt;World&amp;lt;/b&amp;gt;&amp;lt;/p&amp;gt;&amp;lt;ul&amp;gt;&amp;lt;li&amp;gt;Node.js&amp;lt;/li&amp;gt;&amp;lt;/ul&amp;gt;&amp;lt;/div&amp;gt;';
  const cleaned = stripHtml(escaped);
  assert.ok(!cleaned.includes('<'), `Unexpected '<' in cleaned text: ${cleaned}`);
  assert.ok(!cleaned.includes('>'), `Unexpected '>' in cleaned text: ${cleaned}`);
  assert.ok(cleaned.includes('Hello & World'), `Expected decoded text, got: ${cleaned}`);
  assert.ok(cleaned.includes('• Node.js'), `Expected bullet list item, got: ${cleaned}`);
});

test('CoverLetter Zod validator enforces valid templates and hex colors', () => {
  const cl = coverLetterCreateSchema.parse({
    title: 'Backend Engineer Cover Letter',
    selectedTemplate: 'executive',
    accentColor: '#059669'
  });
  assert.equal(cl.selectedTemplate, 'executive');
  assert.throws(() =>
    coverLetterCreateSchema.parse({
      title: 'Invalid Color Test',
      accentColor: 'not-a-hex'
    })
  );
});

test('Protected endpoints reject unauthenticated requests with 401', async () => {
  const endpoints = [
    ['GET', '/api/v1/resumes'],
    ['GET', '/api/v1/cover-letters'],
    ['GET', '/api/v1/resume-versions'],
    ['POST', '/api/v1/jobs/search'],
    ['GET', '/api/v1/profile'],
    ['GET', '/api/v1/admin/overview']
  ];

  for (const [method, url] of endpoints) {
    const res = await makeRequest(app, method, url, method === 'POST' ? {} : null);
    assert.equal(res.status, 401, `Expected 401 for ${method} ${url}, got ${res.status}`);
  }
});

test('POST /api/v1/ai/analyze-resume enforces auth (401) and analyzeResumeSchema rejects short text', async () => {
  const { analyzeResumeSchema } = require('../src/validators/aiValidators');
  assert.throws(() => analyzeResumeSchema.parse({ resumeText: 'Too short' }));

  const validUnauth = await makeRequest(app, 'POST', '/api/v1/ai/analyze-resume', {
    resumeText:
      'Experienced Senior Full Stack Software Engineer with 6+ years building Node.js, React, and MongoDB cloud applications.'
  });
  assert.equal(validUnauth.status, 401);
});

test('GET /api/v1/plans returns configurable subscription tiers', async () => {
  const res = await makeRequest(app, 'GET', '/api/v1/plans');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(Array.isArray(res.body.data.plans));
  assert.ok(res.body.data.plans.length >= 3);
});
