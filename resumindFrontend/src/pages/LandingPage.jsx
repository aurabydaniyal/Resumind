import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  Sparkles,
  FileSearch,
  PenTool,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  HelpCircle,
  LayoutDashboard,
  UserPlus,
  Briefcase,
  FileSignature,
  ClipboardList,
  Mail
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import HeroVisual from '../components/HeroVisual';
import ClassicTemplate from '../components/templates/ClassicTemplate';
import ModernTemplate from '../components/templates/ModernTemplate';
import MinimalTemplate from '../components/templates/MinimalTemplate';
import ExecutiveTemplate from '../components/templates/ExecutiveTemplate';
import CreativeTemplate from '../components/templates/CreativeTemplate';
import A4ResumeViewport from '../components/templates/A4ResumeViewport';
import ColorPickerPopover from '../components/templates/ColorPickerPopover';
import { RESUME_TEMPLATES } from '../components/templates/themeUtils';
import { DEMO_RESUME_DATA } from '../components/templates/demoResumeData';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [activeTemplate, setActiveTemplate] = useState('modern');
  const [activeColor, setActiveColor] = useState('#2563eb');
  const heroRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo('.hero-badge', { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', clearProps: 'all' });
      gsap.fromTo('.hero-title', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.12, ease: 'power2.out', clearProps: 'all' });
      gsap.fromTo('.hero-subtitle', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.24, ease: 'power2.out', clearProps: 'all' });
      gsap.fromTo('.hero-cta', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.35, ease: 'power2.out', clearProps: 'all' });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const renderActivePreview = () => {
    const data = {
      ...DEMO_RESUME_DATA,
      selectedTemplate: activeTemplate,
      accentColor: activeColor
    };
    if (activeTemplate === 'classic') return <ClassicTemplate data={data} />;
    if (activeTemplate === 'minimal') return <MinimalTemplate data={data} />;
    if (activeTemplate === 'executive') return <ExecutiveTemplate data={data} />;
    if (activeTemplate === 'creative') return <CreativeTemplate data={data} />;
    return <ModernTemplate data={data} />;
  };

  return (
    <div ref={heroRef} className="relative overflow-hidden radial-bg min-h-screen">
      <HeroVisual />

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-20 sm:pb-24 text-center">
        <div className="hero-badge inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-space-850/90 border border-electric-500/30 text-electric-400 text-xs font-medium shadow-glass-glow mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Job Assistant & Resume Studio — Zero Fabricated Credentials</span>
        </div>

        <h1 className="hero-title text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.15]">
          Analyze, Tailor, Apply, and Land Offers with{' '}
          <span className="bg-gradient-to-r from-electric-400 via-electric-500 to-blue-300 bg-clip-text text-transparent">
            Resumind AI
          </span>
        </h1>

        <p className="hero-subtitle mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Discover real jobs from global providers, match against job descriptions, generate tailored resumes and A4 cover letters by uploading your resume, and manage your entire job pipeline.
        </p>

        <div className="hero-cta mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-white btn-3d group"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/cover-letter"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-slate-200 bg-space-800/80 hover:bg-space-700/80 border border-blue-500/20"
              >
                <FileSignature className="w-4 h-4 text-electric-400" />
                <span>Cover Letter Studio</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/register"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-white btn-3d group"
              >
                <UserPlus className="w-4 h-4" />
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-slate-200 bg-space-800/80 hover:bg-space-700/80 border border-blue-500/20"
              >
                <span>Sign In to Account</span>
              </Link>
            </>
          )}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-electric-400" />
            <span>5 Resume + 3 Cover Letter A4 Templates</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-electric-400" />
            <span>Real Multi-Provider Job Search</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-electric-400" />
            <span>PDF & Word (DOCX) Export</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-electric-400" />
            <span>Strict Truthfulness Protocol</span>
          </div>
        </div>
      </section>

      {/* Core Modules Grid */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-blue-500/10">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-xs font-bold text-electric-400 tracking-wider uppercase mb-2">Complete Career Suite</h2>
          <p className="text-2xl sm:text-3xl font-bold text-white">Engineered for Honest Career Acceleration</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: FileSearch,
              title: 'ATS Resume Analyzer',
              desc: '100-point rubric evaluation, client-side PDF/DOCX parsing, keyword gaps, and before/after bullet rewrites.',
              to: '/analyzer',
              cta: 'Test Resume'
            },
            {
              icon: PenTool,
              title: '5-Template Resume Builder',
              desc: 'Build from scratch or AI-import your PDF/DOCX. Customize accent colors and export genuine PDF or DOCX files.',
              to: '/builder',
              cta: 'Launch Builder'
            },
            {
              icon: FileSignature,
              title: 'AI Cover Letter Studio',
              desc: 'Upload any resume and generate a faithful tailored cover letter in 3 stunning A4 templates with custom colors.',
              to: '/cover-letter',
              cta: 'Create Cover Letter'
            },
            {
              icon: Briefcase,
              title: 'Multi-Provider Job Discovery',
              desc: 'Search live postings from Himalayas, RemoteOK, Jobicy, Arbeitnow, Greenhouse, Lever & Ashby with weighted match scores.',
              to: '/jobs',
              cta: 'Explore Jobs'
            },
            {
              icon: ClipboardList,
              title: 'Application Pipeline Tracker',
              desc: 'Organize saved, preparing, applied, interview, and offer stages with full timeline history and follow-ups.',
              to: '/applications',
              cta: 'Track Pipeline'
            },
            {
              icon: Mail,
              title: 'Recruiter CRM & Email AI',
              desc: 'Store verified recruiter contacts and generate outreach, application, follow-up, and thank-you drafts.',
              to: '/emails',
              cta: 'Open Assistant'
            }
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <div key={mod.title} className="glass-panel rounded-2xl p-6 sm:p-7 hover:border-blue-500/35 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-electric-600/20 border border-electric-500/30 flex items-center justify-center mb-5">
                    <Icon className="w-5 h-5 text-electric-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{mod.title}</h3>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-6">{mod.desc}</p>
                </div>
                <Link
                  to={isAuthenticated ? mod.to : '/register'}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-electric-400 hover:text-white transition-colors"
                >
                  <span>{isAuthenticated ? mod.cta : 'Sign Up to Access'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive A4 Template Preview Section */}
      <section id="templates" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-blue-500/10">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-xs font-bold text-electric-400 tracking-wider uppercase mb-2">Interactive A4 Showcase</h2>
          <p className="text-2xl sm:text-3xl font-bold text-white">Five Distinct ATS-Ready Resume Templates</p>
          <p className="text-slate-400 text-xs sm:text-sm mt-2">
            Preview in true A4 proportions across desktop and mobile, plus 3 matching Cover Letter templates inside the studio.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-space-850/90 border border-blue-500/20 shadow-glass overflow-x-auto no-scrollbar max-w-full">
              {RESUME_TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.id}
                  onClick={() => setActiveTemplate(tmpl.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    activeTemplate === tmpl.id
                      ? 'bg-electric-600 text-white shadow-glass-glow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>{tmpl.name}</span>
                  {tmpl.badge === 'New' && (
                    <span className="text-[8px] uppercase px-1 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                      New
                    </span>
                  )}
                </button>
              ))}
            </div>

            <ColorPickerPopover
              value={activeColor}
              onChange={setActiveColor}
              buttonClassName="h-10 px-3.5 rounded-xl text-xs font-semibold text-slate-200 bg-space-850/90 hover:bg-space-800 border border-blue-500/25 flex items-center justify-center gap-1.5 shadow-glass whitespace-nowrap"
            />
          </div>
        </div>

        <div className="glass-panel p-3 sm:p-6 md:p-8 rounded-2xl max-w-4xl mx-auto">
          <div className="mb-4 flex items-center justify-between text-xs text-slate-400 border-b border-space-800 pb-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>A4 Paper Preview:</span>
              <strong className="text-white capitalize">{activeTemplate}</strong>
            </span>
            <Link
              to={isAuthenticated ? '/builder' : '/register'}
              className="text-electric-400 hover:text-white font-semibold flex items-center gap-1"
            >
              <span>{isAuthenticated ? 'Edit in Builder' : 'Customize Yours'}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <A4ResumeViewport>{renderActivePreview()}</A4ResumeViewport>
        </div>
      </section>

      {/* Truthfulness Protocol */}
      <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="glass-panel p-6 rounded-xl border-blue-500/30 flex flex-col sm:flex-row items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-electric-600/20 border border-electric-500/30 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6 text-electric-400" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm mb-1">Our Strict Truthfulness Protocol</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Resumind AI never fabricates employers, degrees, certifications, job vacancies, or performance metrics. Documents are parsed directly inside your browser and job listings always link to verified sources.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-blue-500/10">
        <div className="text-center mb-8">
          <h2 className="text-xs font-bold text-electric-400 tracking-wider uppercase mb-2">FAQ</h2>
          <p className="text-2xl font-bold text-white">Frequently Asked Questions</p>
        </div>
        <div className="space-y-4">
          <div className="glass-card p-5 rounded-xl">
            <h4 className="font-semibold text-white text-sm mb-1.5 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-electric-400 shrink-0" />
              <span>How does the Cover Letter generator work?</span>
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Upload your PDF/DOCX resume or choose a saved resume, enter your target role/company, and AI crafts a tailored cover letter grounded strictly in your real achievements—ready to preview in 3 A4 templates and export as PDF or DOCX.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
