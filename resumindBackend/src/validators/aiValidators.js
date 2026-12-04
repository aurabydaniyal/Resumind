const { z } = require('zod');
const { config } = require('../config/env');

const analyzeResumeSchema = z.object({
  resumeText: z
    .string()
    .trim()
    .min(30, 'Extracted resume text must contain at least 30 characters')
    .max(config.MAX_RESUME_TEXT_CHARS, `Resume text cannot exceed ${config.MAX_RESUME_TEXT_CHARS} characters`),
  targetRole: z.string().trim().max(100).optional().default(''),
  jobDescription: z
    .string()
    .trim()
    .max(config.MAX_JOB_DESCRIPTION_CHARS, `Job description cannot exceed ${config.MAX_JOB_DESCRIPTION_CHARS} characters`)
    .optional()
    .default(''),
  resumeTitle: z.string().trim().max(120).optional().default('Uploaded Resume Analysis'),
  resumeId: z.string().optional()
});

const improveResumeSchema = z.object({
  resumeData: z.record(z.any()),
  targetJobDescription: z
    .string()
    .trim()
    .max(config.MAX_JOB_DESCRIPTION_CHARS)
    .optional()
    .default(''),
  targetRole: z.string().trim().max(100).optional().default(''),
  focusSection: z.enum(['all', 'summary', 'experience', 'skills']).optional().default('all')
});

const parseResumeSchema = z.object({
  resumeText: z
    .string()
    .trim()
    .min(30, 'Extracted resume text must contain at least 30 characters')
    .max(config.MAX_RESUME_TEXT_CHARS)
});

const generateCoverLetterSchema = z.object({
  resumeText: z.string().trim().max(config.MAX_RESUME_TEXT_CHARS).optional().default(''),
  resumeId: z.string().optional(),
  resumeData: z.record(z.any()).optional(),
  targetRole: z.string().trim().max(120).optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
  hiringManager: z.string().trim().max(120).optional().default(''),
  jobDescription: z.string().trim().max(config.MAX_JOB_DESCRIPTION_CHARS).optional().default(''),
  tone: z.enum(['executive', 'professional', 'creative', 'concise']).optional().default('professional'),
  selectedTemplate: z.enum(['executive', 'modern', 'classic']).optional().default('modern'),
  accentColor: z.string().trim().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).optional().default('#2563eb'),
  jobId: z.string().optional()
});

const matchJobSchema = z.object({
  jobId: z.string().optional(),
  jobData: z.record(z.any()).optional(),
  resumeId: z.string().optional(),
  resumeText: z.string().trim().max(config.MAX_RESUME_TEXT_CHARS).optional().default(''),
  resumeData: z.record(z.any()).optional()
});

const tailorResumeSchema = z.object({
  resumeId: z.string().min(1, 'Source resume ID is required'),
  jobId: z.string().optional(),
  jobData: z.record(z.any()).optional()
});

const generateEmailSchema = z.object({
  emailType: z
    .enum([
      'application',
      'recruiter_intro',
      'follow_up',
      'interview_thank_you',
      'networking',
      'status_inquiry'
    ])
    .default('application'),
  resumeId: z.string().optional(),
  recruiterName: z.string().trim().max(120).optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
  jobTitle: z.string().trim().max(150).optional().default(''),
  notes: z.string().trim().max(2000).optional().default('')
});

module.exports = {
  analyzeResumeSchema,
  improveResumeSchema,
  parseResumeSchema,
  generateCoverLetterSchema,
  matchJobSchema,
  tailorResumeSchema,
  generateEmailSchema
};
