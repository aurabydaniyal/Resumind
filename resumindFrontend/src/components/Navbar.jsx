import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  FileSearch,
  PenTool,
  User,
  LogOut,
  Menu,
  X,
  History,
  FolderOpen,
  LayoutDashboard,
  ExternalLink,
  ChevronRight,
  Briefcase,
  FileSignature,
  ClipboardList,
  Users,
  Mail,
  ShieldCheck
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-blue-500/15 bg-space-950/85 backdrop-blur-xl transition-all duration-300">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo & Developer Attribution */}
            <div className="flex items-center gap-3">
              <Link to="/" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-electric-600 to-electric-800 p-0.5 flex items-center justify-center shadow-glass-glow group-hover:scale-105 transition-transform">
                  <div className="w-full h-full bg-space-900 rounded-[10px] flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-electric-400 group-hover:text-white transition-colors" />
                  </div>
                </div>
                <span className="font-extrabold text-lg tracking-tight text-white">
                  Resumind <span className="text-electric-400">AI</span>
                </span>
              </Link>

              <a
                href="https://m-daniyal.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-white bg-space-900/90 hover:bg-space-850 px-2.5 py-1 rounded-full border border-blue-500/20 transition-all"
                title="Developed by Daniyal"
              >
                <span className="text-slate-500">By</span>
                <span className="font-semibold text-electric-400 hover:underline">Daniyal</span>
                <ExternalLink className="w-2.5 h-2.5 text-slate-500" />
              </a>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1">
              {isAuthenticated ? (
                <>
                  {[
                    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
                    { to: '/jobs', label: 'Jobs', icon: Briefcase },
                    { to: '/builder', label: 'Builder', icon: PenTool },
                    { to: '/cover-letter', label: 'Cover Letter', icon: FileSignature },
                    { to: '/analyzer', label: 'Analyzer', icon: FileSearch },
                    { to: '/applications', label: 'Tracker', icon: ClipboardList },
                    { to: '/recruiters', label: 'Recruiters', icon: Users },
                    { to: '/emails', label: 'Emails', icon: Mail }
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                          isActive(item.to)
                            ? 'text-white bg-electric-600/25 border border-electric-500/40 shadow-sm'
                            : 'text-slate-300 hover:text-white hover:bg-space-850'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 text-electric-400" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold ${
                        isActive('/admin')
                          ? 'text-white bg-amber-600/25 border border-amber-500/40'
                          : 'text-amber-300 hover:bg-space-850'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Admin</span>
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <a
                    href="/#features"
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-space-850"
                  >
                    Capabilities
                  </a>
                  <a
                    href="/#templates"
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-space-850"
                  >
                    Templates
                  </a>
                  <Link
                    to="/pricing"
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-space-850"
                  >
                    Pricing
                  </Link>
                </>
              )}
            </nav>

            {/* Desktop Auth Controls */}
            <div className="hidden lg:flex items-center gap-2.5">
              {isAuthenticated ? (
                <div className="flex items-center gap-2">
                  <Link
                    to="/account"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-200 hover:text-white bg-space-900 border border-blue-500/20 hover:border-blue-500/40 transition-all"
                  >
                    <div className="w-5 h-5 rounded-full bg-electric-600/30 text-electric-400 flex items-center justify-center font-bold text-[10px]">
                      {user?.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="max-w-[90px] truncate">{user?.name || 'Account'}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 transition-all"
                    title="Sign out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/login"
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-space-850"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-electric-600 hover:bg-electric-500 shadow-glass-glow"
                  >
                    <span>Get Started</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle Button */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2.5 rounded-xl text-slate-300 hover:text-white bg-space-900 border border-blue-500/20"
                aria-label="Open mobile navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-space-950/80 backdrop-blur-sm"
            aria-hidden="true"
          />

          <div className="fixed inset-y-0 right-0 max-w-xs w-full bg-space-900 border-l border-blue-500/25 p-5 shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-space-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-electric-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-extrabold text-white text-base tracking-tight">
                    Resumind <span className="text-electric-400">AI</span>
                  </span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white bg-space-850"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isAuthenticated && (
                <div className="mt-4 p-3 rounded-xl bg-space-850 border border-blue-500/20 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-electric-600/30 text-electric-400 flex items-center justify-center font-bold text-sm">
                    {user?.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="text-xs font-bold text-white truncate">{user?.name}</h4>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-1">
                {isAuthenticated ? (
                  <>
                    {[
                      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
                      { to: '/jobs', label: 'Job Discovery & Match', icon: Briefcase },
                      { to: '/builder', label: 'Resume Builder', icon: PenTool },
                      { to: '/cover-letter', label: 'Cover Letter Studio', icon: FileSignature },
                      { to: '/analyzer', label: 'ATS Analyzer', icon: FileSearch },
                      { to: '/applications', label: 'Application Tracker', icon: ClipboardList },
                      { to: '/recruiters', label: 'Recruiters CRM', icon: Users },
                      { to: '/emails', label: 'Email Assistant', icon: Mail },
                      { to: '/resumes', label: 'My Resumes', icon: FolderOpen },
                      { to: '/analyses', label: 'Analysis History', icon: History },
                      { to: '/pricing', label: 'Plans & Pricing', icon: Sparkles },
                      { to: '/account', label: 'Account Settings', icon: User }
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
                            isActive(item.to)
                              ? 'bg-electric-600 text-white'
                              : 'text-slate-300 hover:bg-space-800 hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-electric-400" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-amber-300 hover:bg-space-800"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Admin Console</span>
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link to="/" className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-space-800">
                      Home
                    </Link>
                    <a
                      href="/#features"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-space-800"
                    >
                      Capabilities
                    </a>
                    <a
                      href="/#templates"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-space-800"
                    >
                      Templates
                    </a>
                    <Link to="/pricing" className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-space-800">
                      Pricing
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="pt-5 border-t border-space-800 space-y-3 mt-5">
              <a
                href="https://m-daniyal.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-space-850 border border-blue-500/20 text-xs text-slate-300"
              >
                <span>Developed by <strong className="text-electric-400">Daniyal</strong></span>
                <ExternalLink className="w-3.5 h-3.5 text-electric-400" />
              </a>

              {isAuthenticated ? (
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-950/40 border border-rose-500/30"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    className="w-full text-center py-2.5 rounded-xl text-xs font-semibold text-slate-300 bg-space-800"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="w-full text-center py-2.5 rounded-xl text-xs font-semibold text-white bg-electric-600"
                  >
                    Get Started Free
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
