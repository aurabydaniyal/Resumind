import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { downloadResumePdf } from '../components/pdf/ResumePdfDocument';
import ClassicTemplate from '../components/templates/ClassicTemplate';
import ModernTemplate from '../components/templates/ModernTemplate';
import MinimalTemplate from '../components/templates/MinimalTemplate';
import ExecutiveTemplate from '../components/templates/ExecutiveTemplate';
import CreativeTemplate from '../components/templates/CreativeTemplate';
import A4ResumeViewport from '../components/templates/A4ResumeViewport';
import ColorPickerPopover from '../components/templates/ColorPickerPopover';
import WeeklyLimitModal, { formatRemainingTime } from '../components/WeeklyLimitModal';
import { RESUME_TEMPLATES } from '../components/templates/themeUtils';
import { DEMO_RESUME_DATA } from '../components/templates/demoResumeData';
import {
  Sparkles,
  FileSearch,
  PenTool,
  Clock,
  ArrowRight,
  Plus,
  Download,
  Trash2,
  FileText,
  Loader2,
  Eye,
  ShieldCheck,
  Briefcase,
  ClipboardList,
  Users,
  Mail,
  FileSignature
} from 'lucide-react';

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [coverLetters, setCoverLetters] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  const [demoTemplate, setDemoTemplate] = useState('modern');
  const [demoColor, setDemoColor] = useState('#2563eb');

  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [limitModalType, setLimitModalType] = useState('resume');

  const quota = user?.weeklyQuota || {
    resumesLimit: 10,
    resumesUsed: 0,
    resumesRemaining: 10,
    analysesLimit: 10,
    analysesUsed: 0,
    analysesRemaining: 10,
    coverLettersLimit: 10,
    coverLettersUsed: 0,
    coverLettersRemaining: 10,
    resetAt: null
  };

  const anyLimitExhausted =
    quota.resumesRemaining <= 0 || quota.analysesRemaining <= 0 || quota.coverLettersRemaining <= 0;
  const fallbackTargetRef = useRef(Date.now() + ONE_WEEK_MS);
  const [countdown, setCountdown] = useState(() =>
    formatRemainingTime(quota.resetAt ? new Date(quota.resetAt).getTime() : fallbackTargetRef.current)
  );

  useEffect(() => {
    refreshUser();
    async function fetchDashboardData() {
      try {
        const [resumesRes, analysesRes, lettersRes, appsRes, jobsRes] = await Promise.allSettled([
          api.listResumes(),
          api.listAnalyses(),
          api.listCoverLetters(),
          api.listApplications(),
          api.listSavedJobs()
        ]);

        if (resumesRes.status === 'fulfilled') setResumes(resumesRes.value.data?.resumes || []);
        if (analysesRes.status === 'fulfilled') setAnalyses(analysesRes.value.data?.analyses || []);
        if (lettersRes.status === 'fulfilled') setCoverLetters(lettersRes.value.data?.coverLetters || []);
        if (appsRes.status === 'fulfilled') setApplications(appsRes.value.data?.applications || []);
        if (jobsRes.status === 'fulfilled') setSavedJobs(jobsRes.value.data?.jobs || []);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [refreshUser]);

  useEffect(() => {
    if (!anyLimitExhausted) return;
    if (quota.resetAt) {
      const parsed = new Date(quota.resetAt).getTime();
      if (!Number.isNaN(parsed) && parsed > Date.now()) {
        fallbackTargetRef.current = parsed;
      }
    }

    const tick = () => {
      const targetMs = quota.resetAt ? new Date(quota.resetAt).getTime() : fallbackTargetRef.current;
      setCountdown(formatRemainingTime(targetMs));
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [anyLimitExhausted, quota.resetAt]);

  const handleNewResumeClick = (e) => {
    if (quota.resumesRemaining <= 0) {
      e.preventDefault();
      setLimitModalType('resume');
      setLimitModalOpen(true);
    } else {
      navigate('/builder');
    }
  };

  const handleAnalyzeResumeClick = (e) => {
    if (quota.analysesRemaining <= 0) {
      e.preventDefault();
      setLimitModalType('analysis');
      setLimitModalOpen(true);
    } else {
      navigate('/analyzer');
    }
  };

  const handleDownload = async (resumeId) => {
    try {
      setDownloadingId(resumeId);
      const res = await api.getResume(resumeId);
      if (res?.data?.resume) {
        await downloadResumePdf(res.data.resume);
      }
    } catch (err) {
      alert(`Could not download PDF: ${err.message}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDeleteResume = async (id, title) => {
    if (!window.confirm(`Delete resume "${title || 'this resume'}"?`)) return;
    try {
      await api.deleteResume(id);
      setResumes((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const renderDemoTemplate = () => {
    const data = {
      ...DEMO_RESUME_DATA,
      selectedTemplate: demoTemplate,
      accentColor: demoColor
    };
    if (demoTemplate === 'classic') return <ClassicTemplate data={data} />;
    if (demoTemplate === 'minimal') return <MinimalTemplate data={data} />;
    if (demoTemplate === 'executive') return <ExecutiveTemplate data={data} />;
    if (demoTemplate === 'creative') return <CreativeTemplate data={data} />;
    return <ModernTemplate data={data} />;
  };

  const avgScore =
    analyses.length > 0
      ? Math.round(analyses.reduce((acc, curr) => acc + (curr.overallScore || 0), 0) / analyses.length)
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <WeeklyLimitModal
        open={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        limitType={limitModalType}
        quota={user?.weeklyQuota}
      />

      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-blue-500/15">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Candidate Hub — <span className="text-electric-400">{user?.name || 'Candidate'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Your complete AI job-search command center: resumes, cover letters, live jobs, and application pipeline.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/cover-letter"
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-electric-300 bg-electric-950/70 hover:bg-electric-900 border border-electric-500/35 transition-all"
          >
            <FileSignature className="w-4 h-4" />
            <span>Cover Letter</span>
          </Link>
          <button
            type="button"
            onClick={handleAnalyzeResumeClick}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-200 bg-space-850 hover:bg-space-800 border border-blue-500/25 transition-all"
          >
            <FileSearch className="w-4 h-4 text-electric-400" />
            <span>Analyze</span>
          </button>
          <button
            type="button"
            onClick={handleNewResumeClick}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white btn-3d"
          >
            <Plus className="w-4 h-4" />
            <span>New Resume</span>
          </button>
        </div>
      </div>

      {/* Weekly Limit Left Status Bar — Live Timer ONLY shows when a limit runs out */}
      <div className="glass-panel px-4 py-3.5 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3 border border-blue-500/20">
        <div className="flex items-center gap-2.5 text-xs">
          <div className="w-7 h-7 rounded-lg bg-electric-600/20 border border-electric-500/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-electric-400" />
          </div>
          <span className="text-slate-300 font-semibold">Weekly Limit Left:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1 rounded-lg bg-space-900 border border-blue-500/20 text-slate-300">
            Resumes:{' '}
            <strong className={quota.resumesRemaining > 0 ? 'text-electric-400' : 'text-amber-400'}>
              {quota.resumesRemaining}/{quota.resumesLimit} left
            </strong>
          </span>
          <span className="px-3 py-1 rounded-lg bg-space-900 border border-blue-500/20 text-slate-300">
            Analyses:{' '}
            <strong className={quota.analysesRemaining > 0 ? 'text-emerald-400' : 'text-amber-400'}>
              {quota.analysesRemaining}/{quota.analysesLimit} left
            </strong>
          </span>
          <span className="px-3 py-1 rounded-lg bg-space-900 border border-blue-500/20 text-slate-300">
            Cover Letters:{' '}
            <strong className={quota.coverLettersRemaining > 0 ? 'text-blue-300' : 'text-amber-400'}>
              {quota.coverLettersRemaining}/{quota.coverLettersLimit} left
            </strong>
          </span>

          {anyLimitExhausted && (
            <button
              type="button"
              onClick={() => {
                setLimitModalType(
                  quota.resumesRemaining <= 0
                    ? 'resume'
                    : quota.analysesRemaining <= 0
                    ? 'analysis'
                    : 'coverLetter'
                );
                setLimitModalOpen(true);
              }}
              className="px-3 py-1 rounded-lg bg-amber-950/70 border border-amber-500/35 text-amber-300 font-mono font-bold inline-flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>
                Resets in: {String(countdown.days).padStart(2, '0')}d {String(countdown.hours).padStart(2, '0')}h{' '}
                {String(countdown.minutes).padStart(2, '0')}m {String(countdown.seconds).padStart(2, '0')}s
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Real Workspace Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card p-4 rounded-2xl">
          <span className="text-[11px] text-slate-400 block mb-1">Resumes</span>
          <strong className="text-2xl font-extrabold text-white">{resumes.length}</strong>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <span className="text-[11px] text-slate-400 block mb-1">Cover Letters</span>
          <strong className="text-2xl font-extrabold text-white">{coverLetters.length}</strong>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <span className="text-[11px] text-slate-400 block mb-1">Saved Jobs</span>
          <strong className="text-2xl font-extrabold text-electric-400">{savedJobs.length}</strong>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <span className="text-[11px] text-slate-400 block mb-1">Applications</span>
          <strong className="text-2xl font-extrabold text-white">{applications.length}</strong>
        </div>
        <div className="glass-card p-4 rounded-2xl col-span-2 lg:col-span-1">
          <span className="text-[11px] text-slate-400 block mb-1">Avg ATS Score</span>
          <strong className="text-2xl font-extrabold text-emerald-400">
            {avgScore !== null ? `${avgScore}/100` : '—'}
          </strong>
        </div>
      </div>

      {/* Feature-Based Quick Access Workspace Grid */}
      <div>
        <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3">
          Career Workspace Modules
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              to: '/jobs',
              icon: Briefcase,
              title: 'Job Discovery & Match',
              desc: 'Search live openings across global boards & compute ATS compatibility.',
              badge: 'Live APIs'
            },
            {
              to: '/cover-letter',
              icon: FileSignature,
              title: 'AI Cover Letter Studio',
              desc: 'Upload any resume & generate tailored A4 cover pages in 3 templates.',
              badge: 'New'
            },
            {
              to: '/builder',
              icon: PenTool,
              title: '5-Template Resume Builder',
              desc: 'Build, AI-import PDF/DOCX, customize colors & export PDF/DOCX.',
              badge: '5 Themes'
            },
            {
              to: '/analyzer',
              icon: FileSearch,
              title: '100-Point ATS Analyzer',
              desc: 'Check keyword gaps, strengths, and before/after bullet rewrites.',
              badge: 'Rubric'
            },
            {
              to: '/applications',
              icon: ClipboardList,
              title: 'Application Pipeline',
              desc: 'Track stages from Saved & Interview to Offer with follow-up dates.',
              badge: 'Tracker'
            },
            {
              to: '/emails',
              icon: Mail,
              title: 'Recruiters & AI Emails',
              desc: 'Manage recruiter contacts and draft follow-up & outreach emails.',
              badge: 'CRM'
            }
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.to}
                to={feat.to}
                className="glass-card p-5 rounded-2xl flex items-start gap-4 group"
              >
                <div className="w-11 h-11 rounded-xl bg-electric-600/20 border border-electric-500/35 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-electric-400 group-hover:text-white transition-colors" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white truncate">{feat.title}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-electric-950 text-electric-300 border border-electric-500/30 shrink-0">
                      {feat.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{feat.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-electric-500" />
          <p className="text-xs">Loading candidate dashboard...</p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Saved Resumes */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-electric-400" />
                <span>My Saved Resumes ({resumes.length})</span>
              </h2>
              {resumes.length > 0 && (
                <Link to="/resumes" className="text-xs font-medium text-electric-400 hover:text-white flex items-center gap-1">
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {resumes.length === 0 ? (
              <div className="glass-panel p-8 rounded-2xl text-center border-dashed border-blue-500/25">
                <h3 className="text-sm font-semibold text-white">No resumes created yet</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                  Build from scratch or import an existing PDF/DOCX in the Resume Builder.
                </p>
                <button
                  type="button"
                  onClick={handleNewResumeClick}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-electric-600 hover:bg-electric-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Build First Resume</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {resumes.slice(0, 6).map((item) => (
                  <div key={item._id} className="glass-card p-5 rounded-xl flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-bold text-white text-sm line-clamp-1">{item.title}</h3>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/30"
                            style={{ backgroundColor: item.accentColor || '#2563eb' }}
                          />
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-space-800 text-electric-400 border border-blue-500/20">
                            {item.selectedTemplate || 'classic'}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 mb-4">
                        {item.targetRole ? `Role: ${item.targetRole}` : 'General Resume'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-space-800 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-500">
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleDownload(item._id)}
                          disabled={downloadingId === item._id}
                          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-space-700"
                          title="Download PDF"
                        >
                          {downloadingId === item._id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-electric-400" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <Link
                          to={`/builder?id=${item._id}`}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold text-white bg-electric-600/30 hover:bg-electric-600 border border-electric-500/40"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDeleteResume(item._id, item.title)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive A4 Paper Template Showcase inside Dashboard */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Eye className="w-5 h-5 text-electric-400" />
                  <span>A4 Resume Template Gallery</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Preview all 5 ATS templates and custom colors in real A4 proportions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-space-900 border border-blue-500/20 overflow-x-auto no-scrollbar max-w-full">
                  {RESUME_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      onClick={() => setDemoTemplate(tmpl.id)}
                      className={`h-7 px-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        demoTemplate === tmpl.id
                          ? 'bg-electric-600 text-white shadow-glass-glow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tmpl.name}
                    </button>
                  ))}
                </div>

                <ColorPickerPopover
                  value={demoColor}
                  onChange={setDemoColor}
                  buttonClassName="h-9 px-3 rounded-xl text-xs font-semibold text-slate-200 bg-space-900 hover:bg-space-850 border border-blue-500/25 flex items-center justify-center gap-1.5 whitespace-nowrap"
                />
              </div>
            </div>

            <div className="glass-panel p-3 sm:p-6 rounded-2xl max-w-4xl mx-auto">
              <A4ResumeViewport>{renderDemoTemplate()}</A4ResumeViewport>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
