const { config } = require('../config/env');
const { z } = require('zod');

// 1. Existing Resume Analysis Response Schema
const analysisResponseSchema = z.object({
  overallScore: z.number().min(0).max(100),
  scoreBreakdown: z.object({
    contentRelevance: z.object({ score: z.number(), max: z.number().default(25), explanation: z.string() }),
    impactClarity: z.object({ score: z.number(), max: z.number().default(20), explanation: z.string() }),
    skillsAlignment: z.object({ score: z.number(), max: z.number().default(20), explanation: z.string() }),
    structureReadability: z.object({ score: z.number(), max: z.number().default(15), explanation: z.string() }),
    completenessConsistency: z.object({ score: z.number(), max: z.number().default(10), explanation: z.string() }),
    languageGrammar: z.object({ score: z.number(), max: z.number().default(10), explanation: z.string() })
  }),
  strengths: z.array(z.object({ title: z.string(), evidence: z.string() })),
  issues: z.array(
    z.object({
      severity: z.enum(['critical', 'warning', 'tip']),
      section: z.string(),
      issue: z.string(),
      recommendation: z.string()
    })
  ),
  keywordGaps: z.array(
    z.object({
      keyword: z.string(),
      context: z.string().optional().default(''),
      recommendation: z.string()
    })
  ),
  rewriteSuggestions: z.array(
    z.object({
      original: z.string(),
      suggested: z.string(),
      reason: z.string(),
      section: z.string().default('Experience')
    })
  ),
  disclaimer: z.string()
});

// 2. Existing Resume Improvement Schema
const improveResponseSchema = z.object({
  proposedSummary: z.string(),
  proposedBullets: z.array(
    z.object({
      company: z.string(),
      role: z.string(),
      original: z.string(),
      improved: z.string(),
      metricAddedOrActionVerb: z.string()
    })
  ),
  skillsSuggestions: z.array(
    z.object({
      category: z.string(),
      suggestedItems: z.array(z.string()),
      rationale: z.string()
    })
  ),
  targetedQuestions: z.array(z.string()),
  changelog: z.array(z.string())
});

// 3. New Structured Resume Parsing Schema (PDF/DOCX text -> Builder fields)
const parsedResumeSchema = z.object({
  title: z.string().default('Imported Resume'),
  targetRole: z.string().default(''),
  personalInfo: z.object({
    fullName: z.string().default(''),
    email: z.string().default(''),
    phone: z.string().default(''),
    location: z.string().default(''),
    linkedin: z.string().default(''),
    website: z.string().default(''),
    github: z.string().default('')
  }),
  summary: z.string().default(''),
  skills: z
    .array(
      z.object({
        category: z.string().default('Skills'),
        items: z.array(z.string()).default([])
      })
    )
    .default([]),
  experience: z
    .array(
      z.object({
        company: z.string().default(''),
        role: z.string().default(''),
        location: z.string().default(''),
        startDate: z.string().default(''),
        endDate: z.string().default(''),
        current: z.boolean().default(false),
        bullets: z.array(z.string()).default([])
      })
    )
    .default([]),
  education: z
    .array(
      z.object({
        institution: z.string().default(''),
        degree: z.string().default(''),
        fieldOfStudy: z.string().default(''),
        startDate: z.string().default(''),
        endDate: z.string().default(''),
        gpa: z.string().default(''),
        bullets: z.array(z.string()).default([])
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().default(''),
        description: z.string().default(''),
        technologies: z.array(z.string()).default([]),
        link: z.string().default(''),
        bullets: z.array(z.string()).default([])
      })
    )
    .default([]),
  certifications: z
    .array(
      z.object({
        name: z.string().default(''),
        issuer: z.string().default(''),
        date: z.string().default(''),
        link: z.string().default('')
      })
    )
    .default([])
});

// 4. New AI Cover Letter Schema
const coverLetterResponseSchema = z.object({
  title: z.string().default('Tailored Cover Letter'),
  senderInfo: z.object({
    fullName: z.string().default(''),
    title: z.string().default(''),
    email: z.string().default(''),
    phone: z.string().default(''),
    location: z.string().default(''),
    linkedin: z.string().default(''),
    website: z.string().default('')
  }),
  recipientInfo: z.object({
    name: z.string().default('Hiring Manager'),
    title: z.string().default('Talent Acquisition'),
    company: z.string().default(''),
    location: z.string().default('')
  }),
  subjectLine: z.string(),
  salutation: z.string().default('Dear Hiring Manager,'),
  openingParagraph: z.string(),
  bodyParagraphs: z.array(z.string()).min(1).max(4),
  keyHighlights: z.array(z.string()).default([]),
  closingParagraph: z.string(),
  signOff: z.string().default('Sincerely,')
});

// 5. New Explainable Job Match Schema (deterministic score calculated in code)
const criterionStatusEnum = z.enum(['Supported', 'Partially Supported', 'Not Evidenced', 'Not Applicable']);

const jobMatchAiSchema = z.object({
  criteria: z.object({
    requiredSkills: z.object({
      ratio: z.number().min(0).max(1),
      status: criterionStatusEnum,
      explanation: z.string()
    }),
    experienceResponsibilities: z.object({
      ratio: z.number().min(0).max(1),
      status: criterionStatusEnum,
      explanation: z.string()
    }),
    jobTitleAlignment: z.object({
      ratio: z.number().min(0).max(1),
      status: criterionStatusEnum,
      explanation: z.string()
    }),
    educationCertifications: z.object({
      ratio: z.number().min(0).max(1),
      status: criterionStatusEnum,
      explanation: z.string()
    }),
    preferredSkills: z.object({
      ratio: z.number().min(0).max(1),
      status: criterionStatusEnum,
      explanation: z.string()
    }),
    locationWorkMode: z.object({
      ratio: z.number().min(0).max(1),
      status: criterionStatusEnum,
      explanation: z.string()
    })
  }),
  matchingSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  strongPoints: z.array(z.string()).default([]),
  weakPoints: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([])
});

const MATCH_WEIGHTS = {
  requiredSkills: 35,
  experienceResponsibilities: 25,
  jobTitleAlignment: 15,
  educationCertifications: 10,
  preferredSkills: 10,
  locationWorkMode: 5
};

function computeDeterministicMatchScore(criteria) {
  let total = 0;
  const breakdown = {};
  for (const [key, weight] of Object.entries(MATCH_WEIGHTS)) {
    const item = criteria[key] || { ratio: 0, status: 'Not Evidenced', explanation: '' };
    const ratio = Math.min(1, Math.max(0, Number(item.ratio) || 0));
    const points = Math.round(ratio * weight);
    total += points;
    breakdown[key] = {
      weight,
      score: points,
      percentage: Math.round(ratio * 100),
      status: item.status,
      explanation: item.explanation
    };
  }
  return {
    overallMatchScore: Math.min(100, Math.max(0, total)),
    breakdown
  };
}

// 6. Tailored Resume Proposal Schema
const tailorResumeSchema = z.object({
  tailoredSummary: z.string(),
  tailoredExperience: z
    .array(
      z.object({
        company: z.string(),
        role: z.string(),
        location: z.string().default(''),
        startDate: z.string().default(''),
        endDate: z.string().default(''),
        current: z.boolean().default(false),
        bullets: z.array(z.string()).default([])
      })
    )
    .default([]),
  prioritizedSkills: z
    .array(
      z.object({
        category: z.string(),
        items: z.array(z.string())
      })
    )
    .default([]),
  changeSummary: z.array(z.string()).default([])
});

// 7. Recruiter / Application Email Draft Schema
const emailDraftAiSchema = z.object({
  subject: z.string(),
  body: z.string()
});

class AIProviderService {
  getApiKey() {
    return (process.env.GROQ_API_KEY || config.GROQ_API_KEY || '').trim();
  }

  getModel() {
    return (process.env.GROQ_MODEL || config.GROQ_MODEL || 'llama-3.3-70b-versatile').trim();
  }

  isConfigured() {
    const key = this.getApiKey();
    return Boolean(key && key.length > 0);
  }

  async callGroqWithModel(modelName, messages, jsonMode = true) {
    const apiKey = this.getApiKey();
    const payload = {
      model: modelName,
      messages,
      temperature: 0.2,
      max_tokens: 4000
    };

    if (jsonMode) {
      payload.response_format = { type: 'json_object' };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeout);
      return response;
    } catch (err) {
      clearTimeout(timeout);
      throw err;
    }
  }

  async callGroq(messages, jsonMode = true) {
    if (!this.isConfigured()) {
      console.error('[AI Provider] GROQ_API_KEY is not configured.');
      const err = new Error(
        'The AI service is temporarily unavailable. Please try again in a few minutes.'
      );
      err.statusCode = 503;
      err.code = 'AI_PROVIDER_NOT_CONFIGURED';
      throw err;
    }

    const requestedModel = this.getModel();
    const candidateModels = Array.from(
      new Set([
        requestedModel,
        'llama-3.3-70b-versatile',
        'openai/gpt-oss-120b',
        'qwen/qwen3.8-27b',
        'openai/gpt-oss-20b'
      ])
    );

    let lastError = null;

    for (const model of candidateModels) {
      try {
        const response = await this.callGroqWithModel(model, messages, jsonMode);

        if (response.ok) {
          const data = await response.json();
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            return content;
          }
        }

        const status = response.status;
        const errorText = await response.text();

        if (status === 429) {
          const err = new Error('AI rate limit exceeded. Please wait a moment and try again.');
          err.statusCode = 429;
          throw err;
        }

        if (status === 401) {
          console.error('[AI Provider] Groq rejected the configured API key (401).');
          const err = new Error('The AI service is temporarily unavailable. Please try again in a few minutes.');
          err.statusCode = 503;
          throw err;
        }

        if (status === 404 || (status === 400 && errorText.includes('decommissioned'))) {
          console.warn(`[AI Provider] Model '${model}' unavailable (${status}). Trying next model...`);
          lastError = new Error(`Model ${model} unavailable: ${errorText.slice(0, 150)}`);
          continue;
        }

        console.error(`[AI Provider] Groq API error (${status}): ${errorText.slice(0, 300)}`);
        const err = new Error('The AI service could not process this request right now. Please try again shortly.');
        err.statusCode = 502;
        throw err;
      } catch (err) {
        if (err.name === 'AbortError') {
          const timeoutErr = new Error('AI request timed out. Please try again with shorter text.');
          timeoutErr.statusCode = 504;
          throw timeoutErr;
        }
        if (err.statusCode) {
          throw err;
        }
        lastError = err;
      }
    }

    if (lastError) {
      console.error('[AI Provider] All candidate models failed:', lastError.message);
    }
    const finalErr = new Error('The AI service is temporarily unavailable. Please try again in a few minutes.');
    finalErr.statusCode = 503;
    throw finalErr;
  }

  async parseJsonWithRepair(raw) {
    try {
      return JSON.parse(raw);
    } catch {
      const repairRaw = await this.callGroq([
        { role: 'system', content: 'You are a JSON repair assistant. Output only strictly valid JSON matching the schema.' },
        { role: 'user', content: `The following JSON is malformed. Fix it and return valid JSON only:\n${raw}` }
      ]);
      return JSON.parse(repairRaw);
    }
  }

  async analyzeResume({ resumeText, targetRole, jobDescription }) {
    const systemPrompt = `You are Resumind AI, an expert executive resume reviewer and ATS analysis specialist.
Your task is to analyze the provided resume text against professional standards and (optionally) the target role / job description.

STRICT TRUTHFULNESS RULES:
1. NEVER fabricate or invent education, employers, titles, dates, skills, certificates, awards, achievements, metrics, or years of experience.
2. The score is an automated estimation based on standard ATS best practices, clarity, and industry standards, NOT a deterministic ATS scanner or guarantee of employment.
3. If no job description is provided, state clearly in skillsAlignment explanation that score is a general industry estimate.

SCORING RUBRIC (TOTAL 100 POINTS):
- contentRelevance (max: 25)
- impactClarity (max: 20)
- skillsAlignment (max: 20)
- structureReadability (max: 15)
- completenessConsistency (max: 10)
- languageGrammar (max: 10)
overallScore MUST equal the sum of the 6 category scores.

OUTPUT FORMAT (STRICT JSON):
{
  "overallScore": number (0-100),
  "scoreBreakdown": {
    "contentRelevance": { "score": number, "max": 25, "explanation": string },
    "impactClarity": { "score": number, "max": 20, "explanation": string },
    "skillsAlignment": { "score": number, "max": 20, "explanation": string },
    "structureReadability": { "score": number, "max": 15, "explanation": string },
    "completenessConsistency": { "score": number, "max": 10, "explanation": string },
    "languageGrammar": { "score": number, "max": 10, "explanation": string }
  },
  "strengths": [ { "title": string, "evidence": string } ],
  "issues": [ { "severity": "critical"|"warning"|"tip", "section": string, "issue": string, "recommendation": string } ],
  "keywordGaps": [ { "keyword": string, "context": string, "recommendation": string } ],
  "rewriteSuggestions": [ { "original": string, "suggested": string, "reason": string, "section": string } ],
  "disclaimer": "This score is an automated estimation based on standard ATS best practices and resume structure guidelines. It is not a guarantee of employment or ATS pass-through."
}`;

    const userPrompt = `Target Role: ${targetRole || 'Not specified'}
Target Job Description:
${jobDescription || 'None provided. Evaluate based on general professional best practices.'}

Resume Text to Analyze:
---BEGIN RESUME---
${resumeText.slice(0, config.MAX_RESUME_TEXT_CHARS)}
---END RESUME---`;

    const raw = await this.callGroq([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    const parsed = await this.parseJsonWithRepair(raw);
    const validated = analysisResponseSchema.parse(parsed);

    const breakdownSum =
      validated.scoreBreakdown.contentRelevance.score +
      validated.scoreBreakdown.impactClarity.score +
      validated.scoreBreakdown.skillsAlignment.score +
      validated.scoreBreakdown.structureReadability.score +
      validated.scoreBreakdown.completenessConsistency.score +
      validated.scoreBreakdown.languageGrammar.score;

    validated.overallScore = Math.min(100, Math.max(0, Math.round(breakdownSum)));
    return validated;
  }

  async improveResume({ resumeData, targetJobDescription, targetRole, focusSection }) {
    const systemPrompt = `You are Resumind AI, a professional career coach and resume editor.
ABSOLUTE TRUTHFULNESS DIRECTIVE:
1. NEVER invent employers, job titles, education, credentials, certifications, metrics, or years of experience.
2. If metrics are missing, suggest bracketed prompts like "[e.g., improved throughput by X%]" or ask targeted questions.
3. Return valid JSON matching:
{
  "proposedSummary": string,
  "proposedBullets": [ { "company": string, "role": string, "original": string, "improved": string, "metricAddedOrActionVerb": string } ],
  "skillsSuggestions": [ { "category": string, "suggestedItems": string[], "rationale": string } ],
  "targetedQuestions": string[],
  "changelog": string[]
}`;

    const userPrompt = `Target Role: ${targetRole || 'Not specified'}
Focus Section: ${focusSection || 'all'}
Target Job Description: ${targetJobDescription || 'None provided.'}

Current Resume Data:
${JSON.stringify(resumeData, null, 2).slice(0, 30000)}`;

    const raw = await this.callGroq([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    const parsed = await this.parseJsonWithRepair(raw);
    return improveResponseSchema.parse(parsed);
  }

  async parseResumeText({ resumeText }) {
    const systemPrompt = `You are Resumind AI's structured resume extractor.
Convert the raw resume text into clean, structured JSON matching Resumind AI's resume builder format.
STRICT RULES:
1. Extract ONLY facts explicitly present in the resume text. Leave unknown fields as empty string "" or empty array [].
2. Group skills logically by category (e.g., "Languages & Frameworks", "Cloud & DevOps", "Tools").
3. Return strictly valid JSON with keys:
{
  "title": string,
  "targetRole": string,
  "personalInfo": { "fullName": string, "email": string, "phone": string, "location": string, "linkedin": string, "website": string, "github": string },
  "summary": string,
  "skills": [ { "category": string, "items": string[] } ],
  "experience": [ { "company": string, "role": string, "location": string, "startDate": string, "endDate": string, "current": boolean, "bullets": string[] } ],
  "education": [ { "institution": string, "degree": string, "fieldOfStudy": string, "startDate": string, "endDate": string, "gpa": string, "bullets": string[] } ],
  "projects": [ { "name": string, "description": string, "technologies": string[], "link": string, "bullets": string[] } ],
  "certifications": [ { "name": string, "issuer": string, "date": string, "link": string } ]
}`;

    const raw = await this.callGroq([
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Extract structured resume JSON from:\n---BEGIN---\n${resumeText.slice(0, config.MAX_RESUME_TEXT_CHARS)}\n---END---`
      }
    ]);

    const parsed = await this.parseJsonWithRepair(raw);
    const validated = parsedResumeSchema.parse(parsed);

    // Ensure unique client-friendly IDs on arrays
    const stamp = Date.now();
    validated.experience = validated.experience.map((e, i) => ({ id: `${stamp}-exp-${i}`, ...e }));
    validated.education = validated.education.map((e, i) => ({ id: `${stamp}-edu-${i}`, ...e }));
    validated.projects = validated.projects.map((p, i) => ({ id: `${stamp}-proj-${i}`, ...p }));
    validated.certifications = validated.certifications.map((c, i) => ({ id: `${stamp}-cert-${i}`, ...c }));

    return validated;
  }

  async generateCoverLetter({
    resumeText,
    resumeData,
    targetRole,
    companyName,
    hiringManager,
    jobDescription,
    tone = 'professional'
  }) {
    const sourceContent = resumeText
      ? resumeText.slice(0, config.MAX_RESUME_TEXT_CHARS)
      : JSON.stringify(resumeData || {}, null, 2).slice(0, 30000);

    const systemPrompt = `You are Resumind AI, an executive career writer specializing in tailored, high-conversion cover letters.
STRICT TRUTHFULNESS RULES:
1. Base EVERY achievement, skill, metric, employer, project, and credential STRICTLY on the candidate's provided resume.
2. NEVER invent companies, degrees, years of experience, or metrics not present in the resume.
3. Extract sender details (fullName, title, email, phone, location, linkedin, website) accurately from the resume.
4. Adapt writing style to the requested tone: "${tone}" (executive | professional | creative | concise).
5. Include 2-3 punchy, evidence-backed bullet strings in "keyHighlights" that showcase the candidate's strongest proof points from their resume.
6. Return strictly valid JSON matching:
{
  "title": string,
  "senderInfo": { "fullName": string, "title": string, "email": string, "phone": string, "location": string, "linkedin": string, "website": string },
  "recipientInfo": { "name": string, "title": string, "company": string, "location": string },
  "subjectLine": string,
  "salutation": string,
  "openingParagraph": string,
  "bodyParagraphs": string[] (2 or 3 compelling paragraphs),
  "keyHighlights": string[] (2 to 4 concise factual highlights),
  "closingParagraph": string,
  "signOff": string
}`;

    const userPrompt = `Target Role: ${targetRole || 'Relevant Role Based on Resume'}
Target Company: ${companyName || 'Target Organization'}
Hiring Manager Name: ${hiringManager || 'Hiring Manager'}
Tone: ${tone}
Target Job Description:
${jobDescription || 'Not provided — align tightly with the candidate’s core strengths and target role.'}

Candidate Resume:
---BEGIN RESUME---
${sourceContent}
---END RESUME---`;

    const raw = await this.callGroq([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    const parsed = await this.parseJsonWithRepair(raw);
    return coverLetterResponseSchema.parse(parsed);
  }

  async analyzeJobMatch({ resumeData, resumeText, job }) {
    const resumeSummary = resumeText
      ? resumeText.slice(0, config.MAX_RESUME_TEXT_CHARS)
      : JSON.stringify(resumeData || {}, null, 2).slice(0, 25000);

    const systemPrompt = `You are Resumind AI's Job Compatibility Analyst.
Compare the candidate's real resume strictly against the provided real job posting.
NEVER fabricate qualifications the resume does not contain.
Evaluate 6 factors (each with ratio between 0.0 and 1.0, status: "Supported"|"Partially Supported"|"Not Evidenced"|"Not Applicable", and concise explanation):
1. requiredSkills (weight 35%)
2. experienceResponsibilities (weight 25%)
3. jobTitleAlignment (weight 15%)
4. educationCertifications (weight 10%)
5. preferredSkills (weight 10%)
6. locationWorkMode (weight 5%)

Return strictly valid JSON matching:
{
  "criteria": {
    "requiredSkills": { "ratio": number, "status": string, "explanation": string },
    "experienceResponsibilities": { "ratio": number, "status": string, "explanation": string },
    "jobTitleAlignment": { "ratio": number, "status": string, "explanation": string },
    "educationCertifications": { "ratio": number, "status": string, "explanation": string },
    "preferredSkills": { "ratio": number, "status": string, "explanation": string },
    "locationWorkMode": { "ratio": number, "status": string, "explanation": string }
  },
  "matchingSkills": string[],
  "missingSkills": string[],
  "strongPoints": string[],
  "weakPoints": string[],
  "suggestions": string[]
}`;

    const userPrompt = `JOB POSTING:
Title: ${job.title || ''}
Company: ${job.company || ''}
Location: ${job.location || 'Unspecified'} (${job.workplaceType || 'unknown'})
Required Skills Listed: ${(job.requiredSkills || []).join(', ')}
Description:
${(job.descriptionText || '').slice(0, 14000)}

CANDIDATE RESUME:
${resumeSummary}`;

    const raw = await this.callGroq([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    const parsed = await this.parseJsonWithRepair(raw);
    const validated = jobMatchAiSchema.parse(parsed);
    const deterministic = computeDeterministicMatchScore(validated.criteria);

    return {
      overallMatchScore: deterministic.overallMatchScore,
      criteriaBreakdown: deterministic.breakdown,
      matchingSkills: validated.matchingSkills,
      missingSkills: validated.missingSkills,
      strongPoints: validated.strongPoints,
      weakPoints: validated.weakPoints,
      suggestions: validated.suggestions,
      disclaimer:
        'This match percentage is an explainable estimate based on your resume content and the job description. It is not an official employer ATS score and does not guarantee hiring.'
    };
  }

  async tailorResumeForJob({ resumeData, job }) {
    const systemPrompt = `You are Resumind AI's Truthful Resume Tailoring Specialist.
Tailor the candidate's existing resume specifically for the target job opening.
ABSOLUTE RULES:
1. NEVER change company names, job titles, employment dates, degrees, or invent skills not grounded in the original resume.
2. You MAY reword the Professional Summary, reorder/prioritize existing skills that match the job, and sharpen existing experience bullets to highlight relevant real work.
3. Document every change made in "changeSummary".
Return strictly valid JSON:
{
  "tailoredSummary": string,
  "tailoredExperience": [ { "company": string, "role": string, "location": string, "startDate": string, "endDate": string, "current": boolean, "bullets": string[] } ],
  "prioritizedSkills": [ { "category": string, "items": string[] } ],
  "changeSummary": string[]
}`;

    const userPrompt = `TARGET JOB:
Title: ${job.title}
Company: ${job.company}
Description: ${(job.descriptionText || '').slice(0, 12000)}

ORIGINAL RESUME DATA:
${JSON.stringify(resumeData, null, 2).slice(0, 24000)}`;

    const raw = await this.callGroq([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    const parsed = await this.parseJsonWithRepair(raw);
    const validated = tailorResumeSchema.parse(parsed);

    // Deterministic fact-verification check: ensure employers & dates weren't fabricated
    const warnings = [];
    const origCompanies = new Set(
      (resumeData.experience || []).map((e) => (e.company || '').trim().toLowerCase()).filter(Boolean)
    );
    for (const exp of validated.tailoredExperience) {
      const comp = (exp.company || '').trim().toLowerCase();
      if (comp && !origCompanies.has(comp)) {
        warnings.push(`Company "${exp.company}" did not match the original resume exactly — please verify.`);
      }
    }

    const mergedTailoredResume = {
      ...resumeData,
      title: `${resumeData.title || 'Resume'} — ${job.company || job.title}`.slice(0, 120),
      targetRole: job.title || resumeData.targetRole || '',
      summary: validated.tailoredSummary || resumeData.summary || '',
      skills: validated.prioritizedSkills.length > 0 ? validated.prioritizedSkills : resumeData.skills || [],
      experience:
        validated.tailoredExperience.length > 0
          ? validated.tailoredExperience.map((item, idx) => ({
              ...(resumeData.experience?.[idx] || {}),
              ...item,
              // Enforce original company/dates if original entry exists
              company: resumeData.experience?.[idx]?.company || item.company,
              startDate: resumeData.experience?.[idx]?.startDate || item.startDate,
              endDate: resumeData.experience?.[idx]?.endDate || item.endDate
            }))
          : resumeData.experience || []
    };

    return {
      tailoredData: mergedTailoredResume,
      changeSummary: validated.changeSummary,
      validationWarnings: warnings,
      modelVersion: this.getModel(),
      promptVersion: 'v2.0'
    };
  }

  async generateRecruiterEmail({
    emailType = 'application',
    candidateName,
    resumeSummary,
    jobTitle,
    companyName,
    recruiterName,
    notes
  }) {
    const typeLabelMap = {
      application: 'Job Application Cover Email',
      recruiter_intro: 'Recruiter Introduction & Outreach',
      follow_up: 'Polite Application Follow-Up Email',
      interview_thank_you: 'Post-Interview Thank-You Email',
      networking: 'Professional Networking Message',
      status_inquiry: 'Application Status Inquiry Email'
    };

    const systemPrompt = `You are Resumind AI's Career Communication Assistant.
Write a crisp, polite, ready-to-send ${typeLabelMap[emailType] || 'professional email'}.
Never invent metrics or credentials not provided. Return JSON only: { "subject": string, "body": string }`;

    const userPrompt = `Email Type: ${typeLabelMap[emailType] || emailType}
Candidate Name: ${candidateName || 'Candidate'}
Recruiter / Recipient Name: ${recruiterName || 'Hiring Team'}
Target Company: ${companyName || 'the organization'}
Target Role: ${jobTitle || 'open position'}
Candidate Summary / Background: ${(resumeSummary || '').slice(0, 4000)}
Extra Context / Notes: ${notes || 'None'}`;

    const raw = await this.callGroq([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]);

    const parsed = await this.parseJsonWithRepair(raw);
    return emailDraftAiSchema.parse(parsed);
  }
}

const service = new AIProviderService();
service.computeDeterministicMatchScore = computeDeterministicMatchScore;
service.MATCH_WEIGHTS = MATCH_WEIGHTS;
module.exports = service;
