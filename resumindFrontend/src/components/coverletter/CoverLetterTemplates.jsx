import React from 'react';
import { getThemePalette } from '../templates/themeUtils';
import { Mail, Phone, MapPin, Globe, CheckCircle2 } from 'lucide-react';

export const COVER_LETTER_TEMPLATES = [
  { id: 'modern', name: 'Modern', badge: 'Popular', desc: 'Crisp accent sidebar & highlight callouts' },
  { id: 'executive', name: 'Executive', badge: 'New', desc: 'Commanding dark header banner' },
  { id: 'classic', name: 'Classic', badge: 'ATS', desc: 'Timeless centered letterhead' }
];

export const DEMO_COVER_LETTER_DATA = {
  title: 'Staff Full Stack Engineer — Vercel',
  targetRole: 'Senior Full Stack & AI Systems Engineer',
  companyName: 'Resumind Partner Labs',
  hiringManager: 'Sarah Jenkins',
  selectedTemplate: 'modern',
  accentColor: '#2563eb',
  tone: 'executive',
  date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
  senderInfo: {
    fullName: 'Daniyal',
    title: 'Senior Full Stack & AI Systems Engineer',
    email: 'daniyal@resumind.ai',
    phone: '+92 (300) 451-8892',
    location: 'Lahore, Pakistan (Remote)',
    linkedin: 'linkedin.com/in/daniyal-dev',
    website: 'm-daniyal.vercel.app'
  },
  recipientInfo: {
    name: 'Sarah Jenkins',
    title: 'VP of Engineering',
    company: 'Resumind Partner Labs',
    location: 'San Francisco, CA (Remote)'
  },
  subjectLine: 'Application for Senior Full Stack & AI Systems Engineer Role',
  salutation: 'Dear Sarah Jenkins,',
  openingParagraph:
    'I am writing to express my strong interest in the Senior Full Stack & AI Systems Engineer position. With 5+ years architecting scalable SaaS web applications using React, Node.js, TypeScript, and LLM orchestration pipelines, I have consistently delivered resilient software that bridges product velocity with measurable engineering reliability.',
  bodyParagraphs: [
    'In my recent engineering work, I architected low-latency REST APIs serving over 120,000 daily active users while reducing average response latency by 42%. By combining structured Zod output validation with automated retry and fallback mechanisms, our AI evaluation workflows achieved 99.6% uptime in production.',
    'Beyond core backend systems, I take deep ownership of user-facing design and performance—building accessible, responsive interfaces and selectable-text vector document exporters engineered to delight customers across both desktop and mobile devices.'
  ],
  keyHighlights: [
    'Architected MERN + Groq LLM evaluation engine achieving 99.6% schema compliance across production workloads.',
    'Reduced P95 backend API response times by 42% through query indexing, caching, and circuit-breaker isolation.',
    'Delivered mobile-first responsive workspaces and pixel-accurate vector PDF/DOCX document generation pipelines.'
  ],
  closingParagraph:
    'I would welcome the opportunity to discuss how my background in distributed SaaS engineering and pragmatic AI systems can contribute to your upcoming roadmap. Thank you for your time and consideration.',
  signOff: 'Warm regards,'
};

export function CoverLetterTemplatePreview({ data = {} }) {
  const template = data.selectedTemplate || 'modern';
  const palette = getThemePalette(data.accentColor || '#2563eb');
  const sender = data.senderInfo || {};
  const recipient = data.recipientInfo || {};

  const contacts = [
    { icon: Mail, text: sender.email },
    { icon: Phone, text: sender.phone },
    { icon: MapPin, text: sender.location },
    { icon: Globe, text: sender.linkedin || sender.website }
  ].filter((c) => Boolean(c.text));

  if (template === 'executive') {
    return (
      <div className="bg-white text-slate-800 p-10 min-h-[1123px] font-sans leading-relaxed">
        {/* Commanding Dark Executive Banner */}
        <div
          className="p-8 -mx-10 -mt-10 mb-8 text-white"
          style={{
            backgroundColor: palette.darker,
            borderBottom: `4px solid ${palette.primary}`
          }}
        >
          <div className="flex items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight uppercase">
                {sender.fullName || 'Candidate Name'}
              </h1>
              {(sender.title || data.targetRole) && (
                <p
                  className="text-sm font-semibold uppercase tracking-widest mt-1"
                  style={{ color: palette.borderLight }}
                >
                  {sender.title || data.targetRole}
                </p>
              )}
            </div>
            <div className="text-right text-xs text-slate-200 space-y-1">
              {contacts.map((c, idx) => (
                <div key={idx}>{c.text}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Date & Recipient */}
        <div className="flex justify-between items-start mb-6 text-xs text-slate-600">
          <div className="space-y-0.5">
            <p className="font-bold text-slate-900 text-sm">
              {recipient.name || data.hiringManager || 'Hiring Manager'}
            </p>
            {recipient.title && <p>{recipient.title}</p>}
            {(recipient.company || data.companyName) && (
              <p className="font-semibold" style={{ color: palette.primary }}>
                {recipient.company || data.companyName}
              </p>
            )}
            {recipient.location && <p>{recipient.location}</p>}
          </div>
          {data.date && <p className="font-medium text-slate-500">{data.date}</p>}
        </div>

        {/* Subject Callout */}
        {data.subjectLine && (
          <div
            className="px-4 py-2.5 rounded-r-lg mb-6 text-sm font-bold"
            style={{
              backgroundColor: palette.lightBg,
              borderLeft: `4px solid ${palette.primary}`,
              color: palette.darker
            }}
          >
            RE: {data.subjectLine}
          </div>
        )}

        {/* Letter Body */}
        <div className="space-y-4 text-[13.5px] text-slate-700 leading-[1.7]">
          <p className="font-bold text-slate-900">{data.salutation || 'Dear Hiring Manager,'}</p>
          {data.openingParagraph && <p>{data.openingParagraph}</p>}
          {(data.bodyParagraphs || []).filter(Boolean).map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {Array.isArray(data.keyHighlights) && data.keyHighlights.filter(Boolean).length > 0 && (
            <div
              className="p-5 rounded-xl my-5 space-y-2.5"
              style={{
                backgroundColor: palette.lightBg,
                border: `1px solid ${palette.borderLight}`
              }}
            >
              <h4
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.dark }}
              >
                Core Value & Proof Points
              </h4>
              <ul className="space-y-1.5 text-[13px] text-slate-800">
                {data.keyHighlights.filter(Boolean).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-4 h-4 shrink-0 mt-0.5"
                      style={{ color: palette.primary }}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.closingParagraph && <p>{data.closingParagraph}</p>}

          <div className="pt-6">
            <p className="text-slate-600">{data.signOff || 'Sincerely,'}</p>
            <p className="text-base font-extrabold text-slate-900 mt-3">
              {sender.fullName || 'Candidate Name'}
            </p>
            {(sender.title || data.targetRole) && (
              <p className="text-xs font-medium" style={{ color: palette.primary }}>
                {sender.title || data.targetRole}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (template === 'classic') {
    return (
      <div className="bg-white text-slate-800 p-12 min-h-[1123px] font-serif leading-relaxed">
        {/* Centered Timeless Letterhead */}
        <div
          className="text-center pb-5 mb-8"
          style={{ borderBottom: `2px solid ${palette.primary}` }}
        >
          <h1
            className="text-3xl font-bold uppercase tracking-wider"
            style={{ color: palette.darker }}
          >
            {sender.fullName || 'Candidate Name'}
          </h1>
          {(sender.title || data.targetRole) && (
            <p
              className="text-xs font-sans font-bold uppercase tracking-widest mt-1"
              style={{ color: palette.primary }}
            >
              {sender.title || data.targetRole}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-sans text-slate-600 mt-2.5">
            {contacts.map((c, idx) => (
              <span key={idx}>
                {c.text}
                {idx < contacts.length - 1 ? '  •' : ''}
              </span>
            ))}
          </div>
        </div>

        {/* Date & Recipient */}
        <div className="font-sans text-xs text-slate-600 space-y-1 mb-6">
          {data.date && <p className="font-semibold text-slate-500 mb-3">{data.date}</p>}
          <p className="font-bold text-slate-900 text-sm">
            {recipient.name || data.hiringManager || 'Hiring Manager'}
          </p>
          {recipient.title && <p>{recipient.title}</p>}
          {(recipient.company || data.companyName) && (
            <p className="font-semibold text-slate-800">{recipient.company || data.companyName}</p>
          )}
          {recipient.location && <p>{recipient.location}</p>}
        </div>

        {data.subjectLine && (
          <p
            className="font-sans text-sm font-bold mb-5 underline underline-offset-4"
            style={{ color: palette.darker }}
          >
            Subject: {data.subjectLine}
          </p>
        )}

        <div className="space-y-4 text-[13.5px] text-slate-800 leading-[1.75]">
          <p className="font-bold">{data.salutation || 'Dear Hiring Manager,'}</p>
          {data.openingParagraph && <p>{data.openingParagraph}</p>}
          {(data.bodyParagraphs || []).filter(Boolean).map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {Array.isArray(data.keyHighlights) && data.keyHighlights.filter(Boolean).length > 0 && (
            <ul className="list-disc pl-6 space-y-1.5 py-2 text-[13px] text-slate-700 font-sans">
              {data.keyHighlights.filter(Boolean).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}

          {data.closingParagraph && <p>{data.closingParagraph}</p>}

          <div className="pt-6 font-sans">
            <p>{data.signOff || 'Sincerely,'}</p>
            <p className="text-base font-bold text-slate-900 mt-4">
              {sender.fullName || 'Candidate Name'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default: Modern Studio Template with crisp left accent bar
  return (
    <div className="bg-white text-slate-800 min-h-[1123px] font-sans flex">
      {/* Left Decorative Accent Spine */}
      <div className="w-3 shrink-0" style={{ backgroundColor: palette.primary }} />

      <div className="flex-1 p-10 leading-relaxed">
        {/* Modern Two-Column Header */}
        <div
          className="flex items-start justify-between gap-6 pb-6 mb-7"
          style={{ borderBottom: `2px solid ${palette.borderLight}` }}
        >
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              {sender.fullName || 'Candidate Name'}
            </h1>
            {(sender.title || data.targetRole) && (
              <p className="text-sm font-bold mt-1" style={{ color: palette.primary }}>
                {sender.title || data.targetRole}
              </p>
            )}
          </div>

          <div className="text-right text-xs text-slate-600 space-y-1">
            {contacts.map((c, idx) => {
              const Icon = c.icon;
              return (
                <div key={idx} className="flex items-center justify-end gap-1.5">
                  <span>{c.text}</span>
                  <Icon className="w-3 h-3 shrink-0" style={{ color: palette.primary }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Date & Recipient Card */}
        <div className="flex items-start justify-between gap-4 mb-6 text-xs">
          <div className="space-y-0.5 text-slate-600">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Addressed To
            </span>
            <p className="font-bold text-slate-900 text-sm">
              {recipient.name || data.hiringManager || 'Hiring Manager'}
            </p>
            {recipient.title && <p>{recipient.title}</p>}
            {(recipient.company || data.companyName) && (
              <p className="font-semibold" style={{ color: palette.dark }}>
                {recipient.company || data.companyName}
              </p>
            )}
            {recipient.location && <p>{recipient.location}</p>}
          </div>
          {data.date && (
            <span
              className="px-3 py-1 rounded-full text-[11px] font-semibold"
              style={{ backgroundColor: palette.lightBg, color: palette.dark }}
            >
              {data.date}
            </span>
          )}
        </div>

        {data.subjectLine && (
          <div className="mb-5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
              Position Reference
            </span>
            <h2 className="text-base font-extrabold" style={{ color: palette.darker }}>
              {data.subjectLine}
            </h2>
          </div>
        )}

        {/* Body */}
        <div className="space-y-4 text-[13.5px] text-slate-700 leading-[1.7]">
          <p className="font-bold text-slate-900">{data.salutation || 'Dear Hiring Manager,'}</p>
          {data.openingParagraph && <p>{data.openingParagraph}</p>}
          {(data.bodyParagraphs || []).filter(Boolean).map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {Array.isArray(data.keyHighlights) && data.keyHighlights.filter(Boolean).length > 0 && (
            <div
              className="p-5 rounded-xl my-5 space-y-2"
              style={{
                backgroundColor: palette.lightBg,
                borderLeft: `3px solid ${palette.primary}`
              }}
            >
              <span
                className="text-[11px] font-extrabold uppercase tracking-wider block"
                style={{ color: palette.dark }}
              >
                Key Career Highlights
              </span>
              <ul className="space-y-1.5 text-[13px] text-slate-800">
                {data.keyHighlights.filter(Boolean).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                      style={{ backgroundColor: palette.primary }}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.closingParagraph && <p>{data.closingParagraph}</p>}

          <div className="pt-6">
            <p className="text-slate-600">{data.signOff || 'Sincerely,'}</p>
            <div className="mt-3 inline-block">
              <p className="text-base font-black text-slate-900">
                {sender.fullName || 'Candidate Name'}
              </p>
              <div className="h-0.5 w-16 mt-1" style={{ backgroundColor: palette.primary }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
