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

module.exports = {
  coverLetterCreateSchema,
  coverLetterUpdateSchema
};
