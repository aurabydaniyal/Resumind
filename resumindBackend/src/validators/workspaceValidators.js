const { z } = require('zod');

const coverLetterCreateSchema = z.object({
  title: z.string().trim().min(1).max(140).default('Tailored Cover Letter'),
  targetRole: z.string().trim().max(120).optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
  hiringManager: z.string().trim().max(120).optional().default('Hiring Manager'),
  selectedTemplate: z.enum(['executive', 'modern', 'classic']).optional().default('modern'),
  accentColor: z.string().trim().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Invalid hex color').optional().default('#2563eb'),
  tone: z.enum(['executive', 'professional', 'creative', 'concise']).optional().default('professional'),
  sourceResumeId: z.string().optional(),
  jobId: z.string().optional(),
  senderInfo: z
    .object({
      fullName: z.string().trim().max(120).optional().default(''),
      title: z.string().trim().max(120).optional().default(''),
      email: z.string().trim().max(120).optional().default(''),
      phone: z.string().trim().max(60).optional().default(''),
      location: z.string().trim().max(120).optional().default(''),
      linkedin: z.string().trim().max(240).optional().default(''),
      website: z.string().trim().max(240).optional().default('')
    })
    .optional()
    .default({}),
  date: z.string().trim().max(60).optional().default(''),
  recipientInfo: z
    .object({
      name: z.string().trim().max(120).optional().default('Hiring Manager'),
      title: z.string().trim().max(120).optional().default(''),
      company: z.string().trim().max(120).optional().default(''),
      location: z.string().trim().max(120).optional().default('')
    })
    .optional()
    .default({}),
  subjectLine: z.string().trim().max(240).optional().default(''),
  salutation: z.string().trim().max(120).optional().default('Dear Hiring Manager,'),
  openingParagraph: z.string().trim().max(2500).optional().default(''),
  bodyParagraphs: z.array(z.string().trim().max(3000)).optional().default([]),
  keyHighlights: z.array(z.string().trim().max(400)).optional().default([]),
  closingParagraph: z.string().trim().max(2000).optional().default(''),
  signOff: z.string().trim().max(100).optional().default('Sincerely,')
});

const coverLetterUpdateSchema = coverLetterCreateSchema.partial();

const applicationCreateSchema = z.object({
  company: z.string().trim().min(1, 'Company is required').max(120),
  jobTitle: z.string().trim().min(1, 'Job title is required').max(150),
  jobUrl: z.string().trim().max(400).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  salaryNote: z.string().trim().max(100).optional().default(''),
  jobId: z.string().optional().nullable(),
  resumeId: z.string().optional().nullable(),
  resumeVersionId: z.string().optional().nullable(),
  coverLetterId: z.string().optional().nullable(),
  recruiterId: z.string().optional().nullable(),
  status: z
    .enum([
      'saved',
      'preparing',
      'applied',
      'assessment',
      'interview',
      'offer',
      'rejected',
      'withdrawn',
      'archived',
      'custom'
    ])
    .optional()
    .default('saved'),
  customStatusLabel: z.string().trim().max(60).optional().default(''),
  appliedAt: z.string().optional().nullable(),
  followUpAt: z.string().optional().nullable(),
  notes: z.string().trim().max(4000).optional().default('')
});

const applicationUpdateSchema = applicationCreateSchema.partial();

const recruiterCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  company: z.string().trim().min(1, 'Company is required').max(120),
  role: z.string().trim().max(120).optional().default('Recruiter'),
  email: z.string().trim().max(160).optional().default(''),
  profileUrl: z.string().trim().max(300).optional().default(''),
  website: z.string().trim().max(300).optional().default(''),
  source: z.string().trim().max(120).optional().default('Manual Entry'),
  verificationStatus: z.enum(['verified', 'unverified']).optional().default('unverified'),
  notes: z.string().trim().max(2000).optional().default(''),
  relatedJobId: z.string().optional().nullable(),
  relatedApplicationId: z.string().optional().nullable()
});

const recruiterUpdateSchema = recruiterCreateSchema.partial();

const emailDraftCreateSchema = z.object({
  recruiterId: z.string().optional().nullable(),
  applicationId: z.string().optional().nullable(),
  emailType: z
    .enum([
      'application',
      'recruiter_intro',
      'follow_up',
      'interview_thank_you',
      'networking',
      'status_inquiry'
    ])
    .optional()
    .default('application'),
  recipientName: z.string().trim().max(120).optional().default(''),
  recipientEmail: z.string().trim().max(160).optional().default(''),
  subject: z.string().trim().min(1, 'Subject is required').max(240),
  body: z.string().trim().min(1, 'Email body is required').max(8000),
  attachmentType: z.enum(['none', 'resume', 'coverLetter']).optional().default('none'),
  attachmentLabel: z.string().trim().max(160).optional().default('')
});

const emailDraftUpdateSchema = emailDraftCreateSchema.partial();

module.exports = {
  coverLetterCreateSchema,
  coverLetterUpdateSchema,
  applicationCreateSchema,
  applicationUpdateSchema,
  recruiterCreateSchema,
  recruiterUpdateSchema,
  emailDraftCreateSchema,
  emailDraftUpdateSchema
};
