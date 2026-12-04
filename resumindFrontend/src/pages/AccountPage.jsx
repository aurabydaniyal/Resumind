import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { formatRemainingTime } from '../components/WeeklyLimitModal';
import {
  User,
  Shield,
  LogOut,
  CheckCircle2,
  Lock,
  Mail,
  FileText,
  Sparkles,
  PenTool,
  FileSearch,
  Award,
  Calendar,
  ArrowRight,
  Clock,
  ShieldCheck,
  Download,
  Trash2,
  Save,
  Sliders
} from 'lucide-react';

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function AccountPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [resumesCount, setResumesCount] = useState(0);
  const [analysesCount, setAnalysesCount] = useState(0);
  const [bestScore, setBestScore] = useState(null);

  // Editable Profile & Job Preferences
  const [fullName, setFullName] = useState(user?.name || '');
  const [headline, setHeadline] = useState(user?.profile?.headline || '');
  const [location, setLocation] = useState(user?.profile?.location || '');
  const [targetRolesInput, setTargetRolesInput] = useState(
    (user?.preferences?.targetRoles || []).join(', ')
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  // Account Deletion Confirmation
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');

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
    refreshUser().then((fresh) => {
      if (fresh) {
        setFullName(fresh.name || '');
        setHeadline(fresh.profile?.headline || '');
        setLocation(fresh.profile?.location || '');
        setTargetRolesInput((fresh.preferences?.targetRoles || []).join(', '));
      }
    });
    async function loadUserActivity() {
      try {
        const [resumesRes, analysesRes] = await Promise.allSettled([
          api.listResumes(),
          api.listAnalyses()
        ]);
        if (resumesRes.status === 'fulfilled') {
          setResumesCount((resumesRes.value?.data?.resumes || []).length);
        }
        if (analysesRes.status === 'fulfilled') {
          const a = analysesRes.value?.data?.analyses || [];
          setAnalysesCount(a.length);
          if (a.length > 0) {
            setBestScore(Math.max(...a.map((item) => item.overallScore || 0)));
          }
        }
      } catch {
        // silent
      }
    }
    loadUserActivity();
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
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [anyLimitExhausted, quota.resetAt]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      await api.updateProfile({
        name: fullName.trim(),
        profile: { headline: headline.trim(), location: location.trim() }
      });
      await api.updatePreferences({
        targetRoles: targetRolesInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        onboardingCompleted: true
      });
      await refreshUser();
      setProfileMsg('Profile and job preferences saved!');
      setTimeout(() => setProfileMsg(''), 3500);
    } catch (err) {
      setProfileMsg(err.message || 'Update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportData = async () => {
    try {
      const res = await api.exportAccountData();
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resumind-workspace-export.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Export failed.');
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError('');
    try {
      await api.deleteAccount(deletePassword);
      logout();
      navigate('/');
    } catch (err) {
      setDeleteError(err.message || 'Could not delete account.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : 'Active Member';

  const initials = (user?.name || 'Candidate')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const resumesPercent = Math.min(100, Math.round((quota.resumesUsed / quota.resumesLimit) * 100));
  const analysesPercent = Math.min(100, Math.round((quota.analysesUsed / quota.analysesLimit) * 100));
  const coverPercent = Math.min(
    100,
    Math.round(((quota.coverLettersUsed || 0) / (quota.coverLettersLimit || 10)) * 100)
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 radial-bg">
      {/* 3D Profile Banner Header */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-electric-600/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-electric-500 via-electric-600 to-blue-800 p-0.5 shadow-blue-glow shrink-0">
              <div className="w-full h-full bg-space-900/90 rounded-[14px] flex items-center justify-center text-xl sm:text-2xl font-extrabold text-white tracking-wider">
                {initials}
              </div>
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 text-[11px] font-semibold mb-1.5">
                <CheckCircle2 className="w-3 h-3" />
                <span>Verified Candidate Profile</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
                {user?.name || 'Candidate'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 break-all mt-0.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-electric-400 shrink-0" />
                <span>{user?.email || 'No email listed'}</span>
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-950/50 hover:bg-rose-900/70 border border-rose-500/30 transition-all shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Career Activity Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="glass-card p-5 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-electric-600/20 border border-electric-500/30 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6 text-electric-400" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block mb-0.5">Saved Resumes</span>
            <strong className="text-2xl font-extrabold text-white">{resumesCount}</strong>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block mb-0.5">Top ATS Score</span>
            <strong className="text-2xl font-extrabold text-white">
              {bestScore !== null ? `${bestScore}/100` : '—'}
            </strong>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6 text-electric-400" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block mb-0.5">ATS Reviews Run</span>
            <strong className="text-2xl font-extrabold text-white">{analysesCount}</strong>
          </div>
        </div>
      </div>

      {/* Weekly Usage Limits Section (Timer only visible when a limit runs out) */}
      <div className="glass-panel p-6 sm:p-7 rounded-2xl space-y-5 border border-blue-500/25">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-blue-500/15">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-electric-400" />
              <span>Weekly Usage Limit Left</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Each account includes 10 weekly resume builds, 10 ATS analyses, and 10 AI cover letters.
            </p>
          </div>

          {anyLimitExhausted ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-950/70 border border-amber-500/35 text-xs">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-amber-200">Limit resets in:</span>
              <strong className="font-mono font-bold text-white">
                {String(countdown.days).padStart(2, '0')}d {String(countdown.hours).padStart(2, '0')}h{' '}
                {String(countdown.minutes).padStart(2, '0')}m {String(countdown.seconds).padStart(2, '0')}s
              </strong>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Weekly Quota Active</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-space-850/90 border border-blue-500/20 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-white uppercase">Resume Builds</h3>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-space-900 text-electric-400">
                {quota.resumesRemaining}/{quota.resumesLimit} left
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-space-950 overflow-hidden">
              <div className="h-full bg-electric-500" style={{ width: `${resumesPercent}%` }} />
            </div>
            <p className="text-[11px] text-slate-400">Used: {quota.resumesUsed} (editing unlimited)</p>
          </div>

          <div className="p-4 rounded-2xl bg-space-850/90 border border-blue-500/20 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-white uppercase">ATS Analyses</h3>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-space-900 text-emerald-400">
                {quota.analysesRemaining}/{quota.analysesLimit} left
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-space-950 overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${analysesPercent}%` }} />
            </div>
            <p className="text-[11px] text-slate-400">Used: {quota.analysesUsed} this week</p>
          </div>

          <div className="p-4 rounded-2xl bg-space-850/90 border border-blue-500/20 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-white uppercase">Cover Letters</h3>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-space-900 text-blue-300">
                {quota.coverLettersRemaining ?? 10}/{quota.coverLettersLimit ?? 10} left
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-space-950 overflow-hidden">
              <div className="h-full bg-blue-400" style={{ width: `${coverPercent}%` }} />
            </div>
            <p className="text-[11px] text-slate-400">Used: {quota.coverLettersUsed || 0} this week</p>
          </div>
        </div>
      </div>

      {/* Editable Profile & Preferences + Account Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-electric-400" />
              <span>Profile & Search Preferences</span>
            </h2>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-electric-400" />
              {memberSince}
            </span>
          </div>

          {profileMsg && (
            <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs">
              {profileMsg}
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Professional Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Full Stack Software Engineer"
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Preferred Location / Timezone</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Remote / Lahore / London"
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Target Job Roles (comma separated)</label>
              <input
                type="text"
                value={targetRolesInput}
                onChange={(e) => setTargetRolesInput(e.target.value)}
                placeholder="React Developer, Backend Engineer"
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingProfile ? 'Saving...' : 'Save Profile & Preferences'}</span>
          </button>
        </form>

        {/* Privacy Controls, Export & Account Deletion */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Lock className="w-4 h-4 text-electric-400" />
              <span>Data Ownership & Privacy</span>
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Download a full JSON archive of your saved resumes, cover letters, ATS reports, job matches, and applications anytime, or permanently delete your account.
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleExportData}
                className="w-full p-3.5 rounded-xl bg-space-850 hover:bg-space-800 border border-blue-500/25 flex items-center justify-between text-xs font-semibold text-white transition-all"
              >
                <span className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-electric-400" />
                  <span>Export All Workspace Data (JSON)</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              <Link
                to="/pricing"
                className="w-full p-3.5 rounded-xl bg-space-850 hover:bg-space-800 border border-blue-500/25 flex items-center justify-between text-xs font-semibold text-white transition-all"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-electric-400" />
                  <span>Current Plan: <span className="uppercase text-electric-400">{user?.planSlug || 'free'}</span></span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="w-full py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-950/40 hover:bg-rose-950/70 border border-rose-500/30 flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account & All Data</span>
          </button>
        </div>
      </div>

      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-space-950/85 backdrop-blur-md">
          <form onSubmit={handleDeleteAccount} className="glass-panel w-full max-w-md rounded-2xl p-6 space-y-4 border border-rose-500/35">
            <h3 className="text-base font-bold text-white">Confirm Permanent Account Deletion</h3>
            <p className="text-xs text-slate-300">
              This will permanently remove your account, saved resumes, cover letters, applications, and ATS history. Enter your password to confirm.
            </p>
            {deleteError && <p className="text-xs text-rose-400">{deleteError}</p>}
            <input
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter account password"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-space-850 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white"
              >
                Permanently Delete
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
