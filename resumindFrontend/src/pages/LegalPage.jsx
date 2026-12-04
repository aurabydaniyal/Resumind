import React from 'react';
import { Shield, FileText } from 'lucide-react';

export function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 radial-bg">
      <div className="glass-panel p-6 sm:p-10 rounded-3xl space-y-5">
        <div className="flex items-center gap-2 text-electric-400 text-xs font-bold uppercase tracking-wider">
          <Shield className="w-4 h-4" />
          <span>Privacy Policy</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Resumind AI Privacy Commitment</h1>
        <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p>
            <strong>In-Browser Document Parsing:</strong> When you upload a PDF, DOCX, or TXT file to Resumind AI for resume analysis, builder import, or cover letter generation, text extraction runs locally inside your browser. Raw files are not uploaded to public directories.
          </p>
          <p>
            <strong>Private User Isolation:</strong> Every saved resume, cover letter, tailored version, recruiter contact, email draft, and application record is strictly scoped to your authenticated account. Other users cannot view or access your data.
          </p>
          <p>
            <strong>Full Ownership, Export & Deletion:</strong> You can export a complete JSON copy of your personal workspace data or permanently delete your account and all associated records at any time from Account Settings.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 radial-bg">
      <div className="glass-panel p-6 sm:p-10 rounded-3xl space-y-5">
        <div className="flex items-center gap-2 text-electric-400 text-xs font-bold uppercase tracking-wider">
          <FileText className="w-4 h-4" />
          <span>Terms of Service</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Terms of Use & Truthfulness Protocol</h1>
        <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p>
            <strong>Advisory Estimates Only:</strong> ATS rubric scores and Job Compatibility Match percentages are automated estimates based on industry best practices. They do not guarantee interviews, employment, or proprietary ATS pass-through.
          </p>
          <p>
            <strong>Authentic Career Representation:</strong> Resumind AI never fabricates employers, degrees, dates, or performance metrics. Users remain responsible for reviewing and confirming the accuracy of generated resumes, cover letters, and email drafts before submission.
          </p>
          <p>
            <strong>Permitted Job Sources:</strong> Job listings displayed in Job Discovery come from public APIs and company ATS boards with clear source attribution and original application URLs.
          </p>
        </div>
      </div>
    </div>
  );
}
