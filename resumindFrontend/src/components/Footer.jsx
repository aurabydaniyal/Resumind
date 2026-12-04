import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Shield, Cpu, Lock, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-blue-500/15 bg-space-950 text-slate-400 text-sm mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-electric-600 flex items-center justify-center shadow-glass-glow">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-white text-base tracking-tight">
                Resumind <span className="text-electric-400">AI</span>
              </span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed max-w-md">
              Complete AI career platform featuring ATS rubric scoring, 5-template Resume Builder, AI Cover Letter Studio, live multi-provider job discovery, and application tracking without fabricating credentials.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-electric-400" /> Client-side parsing
              </span>
              <span className="flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-electric-400" /> Private & Secure
              </span>
              <span className="flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-electric-400" /> Verified AI Engine
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-3">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/jobs" className="hover:text-electric-400 transition-colors">
                  Job Discovery & Match
                </Link>
              </li>
              <li>
                <Link to="/builder" className="hover:text-electric-400 transition-colors">
                  Resume Builder
                </Link>
              </li>
              <li>
                <Link to="/cover-letter" className="hover:text-electric-400 transition-colors">
                  Cover Letter Studio
                </Link>
              </li>
              <li>
                <Link to="/analyzer" className="hover:text-electric-400 transition-colors">
                  Resume Analyzer
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-electric-400 transition-colors">
                  Plans & Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-3">Legal & Developer</h4>
            <ul className="space-y-2 text-xs mb-3">
              <li>
                <Link to="/privacy" className="hover:text-electric-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-electric-400 transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
            <div className="p-3 rounded-xl bg-space-900 border border-blue-500/20 text-xs">
              <p className="text-slate-300">
                Crafted by <strong className="text-white">Daniyal</strong>
              </p>
              <a
                href="https://m-daniyal.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-electric-400 hover:text-white mt-1"
              >
                <span>Visit Portfolio</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-space-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="text-center sm:text-left">
            Disclaimer: ATS and Job Match scores are automated estimates and do not guarantee hiring.
          </p>
          <div className="flex items-center gap-2">
            <span>&copy; {new Date().getFullYear()} Resumind AI</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
