import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { downloadResumePdf } from '../components/pdf/ResumePdfDocument';
import { downloadResumeDocx } from '../services/docxExporter';
import WeeklyLimitModal from '../components/WeeklyLimitModal';
import {
  Briefcase,
  Search,
  MapPin,
  Globe,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Sparkles,
  Wand2,
  FileSignature,
  X,
  Loader2,
  Plus,
  Link2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Building2,
  Download
} from 'lucide-react';

/**
 * Client-side plain text safeguard so HTML tags/entities never show up on UI cards
 * even if an older DB document cached raw HTML.
 */
function toPlainText(input = '') {
  if (!input || typeof input !== 'string') return '';
  let str = input
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ');
  str = str
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
  return str;
}

export default function JobsPage() {
  const { user, updateQuota, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('discover'); // 'discover' | 'saved' | 'boards'
  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [workplaceType, setWorkplaceType] = useState('all');
  const [providerFilter, setProviderFilter] = useState('all');

  const [jobs, setJobs] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [providerStatuses, setProviderStatuses] = useState([]);
  const [boards, setBoards] = useState([]);
  const [resumes, setResumes] = useState([]);

  const [searching, setSearching] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Job Details / Match / Tailor Modal
  const [activeJob, setActiveJob] = useState(null);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [matchResult, setMatchResult] = useState(null);
  const [matching, setMatching] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [tailoredVersion, setTailoredVersion] = useState(null);

  // URL Import Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [importTitle, setImportTitle] = useState('');
  const [importCompany, setImportCompany] = useState('');
  const [importDesc, setImportDesc] = useState('');
  const [importing, setImporting] = useState(false);

  // Add Board Form
  const [boardCompany, setBoardCompany] = useState('');
  const [boardProvider, setBoardProvider] = useState('greenhouse');
  const [boardId, setBoardId] = useState('');

  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const runLiveJobSearch = useCallback(
    async (customFilters = null) => {
      setError('');
      setSearching(true);
      try {
        const res = await api.searchJobs(
          customFilters || {
            query: query.trim(),
            location: locationFilter.trim(),
            workplaceType,
            provider: providerFilter,
            limit: 24
          }
        );
        if (res?.data?.quota) updateQuota(res.data.quota);
        setJobs(res?.data?.jobs || []);
        setProviderStatuses(res?.data?.providerStatuses || []);
      } catch (err) {
        if (err.code === 'WEEKLY_LIMIT_REACHED' || err.status === 429) {
          setLimitModalOpen(true);
        } else {
          setError(err.message || 'Could not fetch live job listings right now.');
        }
      } finally {
        setSearching(false);
      }
    },
    [query, locationFilter, workplaceType, providerFilter, updateQuota]
  );

  // Load saved resumes, saved jobs, company boards, and immediately fetch real live jobs from internet APIs
  useEffect(() => {
    refreshUser();
    Promise.allSettled([api.listResumes(), api.listSavedJobs(), api.listCompanyBoards()]).then(
      ([resRes, savedRes, boardsRes]) => {
        if (resRes.status === 'fulfilled') {
          const list = resRes.value?.data?.resumes || [];
          setResumes(list);
          if (list.length > 0) setSelectedResumeId(list[0]._id);
        }
        if (savedRes.status === 'fulfilled') {
          setSavedJobs(savedRes.value?.data?.jobs || []);
        }
        if (boardsRes.status === 'fulfilled') {
          setBoards(boardsRes.value?.data?.boards || []);
        }
      }
    );
    runLiveJobSearch({ query: '', location: '', workplaceType: 'all', provider: 'all', limit: 24 });
  }, [refreshUser]);

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    runLiveJobSearch();
  };

  const refreshSaved = async () => {
    setLoadingSaved(true);
    try {
      const res = await api.listSavedJobs();
      setSavedJobs(res?.data?.jobs || []);
    } catch {
      // silent
    } finally {
      setLoadingSaved(false);
    }
  };

  const handleToggleSave = async (job) => {
    if (!job._id) return;
    try {
      if (job.isSaved) {
        await api.unsaveJob(job._id);
      } else {
        await api.saveJob(job._id);
      }
      setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, isSaved: !j.isSaved } : j)));
      refreshSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDismiss = async (jobId) => {
    try {
      await api.dismissJob(jobId);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
    } catch (err) {
      setError(err.message);
    }
  };

  const openMatchModal = (job) => {
    setActiveJob(job);
    setMatchResult(job.matchResult || null);
    setTailoredVersion(null);
  };

  const handleRunMatch = async () => {
    if (!activeJob || !selectedResumeId) {
      setError('Please create/save a resume in Builder first to analyze job compatibility.');
      return;
    }
    setMatching(true);
    setError('');
    try {
      const res = await api.matchJob({
        jobId: activeJob._id,
        jobData: activeJob._id ? undefined : activeJob,
        resumeId: selectedResumeId
      });
      if (res?.data?.matchResult) {
        setMatchResult(res.data.matchResult);
      }
    } catch (err) {
      setError(err.message || 'Match calculation failed.');
    } finally {
      setMatching(false);
    }
  };

  const handleTailorResume = async () => {
    if (!activeJob || !selectedResumeId) return;
    setTailoring(true);
    setError('');
    try {
      const res = await api.tailorResume({
        resumeId: selectedResumeId,
        jobId: activeJob._id,
        jobData: activeJob._id ? undefined : activeJob
      });
      if (res?.data?.version) {
        setTailoredVersion(res.data.version);
      }
    } catch (err) {
      setError(err.message || 'Could not generate tailored resume version.');
    } finally {
      setTailoring(false);
    }
  };

  const handleImportUrl = async (e) => {
    e.preventDefault();
    setImporting(true);
    setError('');
    try {
      const res = await api.importJobUrl({
        url: importUrl.trim(),
        title: importTitle.trim(),
        company: importCompany.trim(),
        descriptionText: importDesc.trim()
      });
      if (res?.data?.job) {
        setSavedJobs((prev) => [res.data.job, ...prev]);
        setImportModalOpen(false);
        setImportUrl('');
        setImportTitle('');
        setImportCompany('');
        setImportDesc('');
        setTab('saved');
        setNotice('Job URL imported and saved!');
      }
    } catch (err) {
      setError(err.message || 'URL import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleAddBoard = async (e) => {
    e.preventDefault();
    try {
      const res = await api.addCompanyBoard({
        companyName: boardCompany.trim(),
        provider: boardProvider,
        boardIdentifier: boardId.trim()
      });
      if (res?.data?.board) {
        setBoards((prev) => [res.data.board, ...prev]);
        setBoardCompany('');
        setBoardId('');
        setNotice('Company ATS board added! Refresh jobs to sync live openings.');
      }
    } catch (err) {
      setError(err.message || 'Could not add board.');
    }
  };

  const displayedJobs = tab === 'saved' ? savedJobs : jobs;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 radial-bg">
      <WeeklyLimitModal
        open={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        limitType="jobSearch"
        quota={user?.weeklyQuota}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-blue-500/15">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Live Job Discovery & AI Match
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real live jobs fetched directly from Himalayas, RemoteOK, Jobicy, Arbeitnow, Greenhouse, Lever & Ashby.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-200 bg-space-850 hover:bg-space-800 border border-blue-500/25 flex items-center gap-1.5"
          >
            <Link2 className="w-3.5 h-3.5 text-electric-400" />
            <span>Import External URL</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-white bg-electric-600/25 border border-electric-500/35 flex items-center gap-1.5"
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-electric-400" />
            <span>Saved ({savedJobs.length})</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-space-900 border border-blue-500/20 w-full sm:w-fit text-xs font-semibold overflow-x-auto no-scrollbar">
        {[
          { id: 'discover', label: 'Live Internet Jobs' },
          { id: 'saved', label: `Saved Jobs (${savedJobs.length})` },
          { id: 'boards', label: `Company ATS Boards (${boards.length})` }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              tab === item.id ? 'bg-electric-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {tab === 'boards' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddBoard} className="glass-panel p-5 rounded-2xl space-y-3 h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-electric-400" />
              <span>Add Company ATS Board</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Register public Greenhouse, Lever, or Ashby company slugs directly.
            </p>
            <input
              type="text"
              required
              value={boardCompany}
              onChange={(e) => setBoardCompany(e.target.value)}
              placeholder="Company Name (e.g. Stripe)"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <select
              value={boardProvider}
              onChange={(e) => setBoardProvider(e.target.value)}
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            >
              <option value="greenhouse">Greenhouse</option>
              <option value="lever">Lever</option>
              <option value="ashby">Ashby</option>
            </select>
            <input
              type="text"
              required
              value={boardId}
              onChange={(e) => setBoardId(e.target.value)}
              placeholder="Board Slug (e.g. stripe)"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl text-xs font-bold text-white btn-3d">
              Add Public ATS Board
            </button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {boards.map((b) => (
              <div key={b._id} className="glass-card p-4 rounded-xl flex items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-white text-sm">{b.companyName}</h4>
                  <p className="text-xs text-electric-400 capitalize">
                    {b.provider} • <span className="font-mono">{b.boardIdentifier}</span>
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/70 text-emerald-400 border border-emerald-500/30">
                  {b.enabled ? 'Active' : 'Disabled'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {tab === 'discover' && (
            <form onSubmit={handleSearch} className="glass-panel p-4 sm:p-5 rounded-2xl space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-2 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Role, skill or keyword (e.g. React, Python, Engineer)"
                    className="w-full pl-9 pr-3 py-2 rounded-xl glass-input text-xs"
                  />
                </div>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    placeholder="Location / Country"
                    className="w-full pl-9 pr-3 py-2 rounded-xl glass-input text-xs"
                  />
                </div>
                <select
                  value={workplaceType}
                  onChange={(e) => setWorkplaceType(e.target.value)}
                  className="px-3 py-2 rounded-xl glass-input text-xs"
                >
                  <option value="all">All Work Modes</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">On-site</option>
                </select>
                <button
                  type="submit"
                  disabled={searching}
                  className="py-2 px-4 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-2"
                >
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{searching ? 'Fetching...' : 'Search Live Jobs'}</span>
                </button>
              </div>

              {providerStatuses.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-blue-500/15 text-[11px]">
                  <span className="text-slate-400 font-semibold mr-1">Live Sources:</span>
                  {providerStatuses.map((ps) => (
                    <button
                      key={ps.providerId}
                      type="button"
                      onClick={() =>
                        setProviderFilter((prev) => (prev === ps.providerId ? 'all' : ps.providerId))
                      }
                      className={`px-2.5 py-1 rounded-full border flex items-center gap-1.5 transition-all ${
                        providerFilter === ps.providerId
                          ? 'bg-electric-600 text-white border-electric-400'
                          : ps.status === 'healthy'
                          ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/25'
                          : ps.status === 'disabled'
                          ? 'bg-space-900 text-slate-500 border-slate-700'
                          : 'bg-amber-950/40 text-amber-300 border-amber-500/25'
                      }`}
                      title={ps.message || ''}
                    >
                      <span className="font-semibold">{ps.displayName}</span>
                      <span>({ps.count || 0})</span>
                    </button>
                  ))}
                </div>
              )}
            </form>
          )}

          {searching || loadingSaved ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-electric-500" />
              <p className="text-xs">Fetching live job openings from the internet...</p>
            </div>
          ) : displayedJobs.length === 0 ? (
            <div className="glass-panel p-10 rounded-2xl text-center space-y-3">
              <Briefcase className="w-10 h-10 text-electric-400 mx-auto" />
              <h3 className="text-base font-bold text-white">
                {tab === 'saved' ? 'No saved jobs yet' : 'No matching live jobs found'}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {tab === 'saved'
                  ? 'Bookmark jobs from Live Internet Jobs or import any external job URL manually.'
                  : 'Try clearing search filters or clicking Search Live Jobs again.'}
              </p>
              {tab === 'discover' && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setLocationFilter('');
                    setWorkplaceType('all');
                    setProviderFilter('all');
                    runLiveJobSearch({ query: '', location: '', workplaceType: 'all', provider: 'all', limit: 24 });
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-3d inline-flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  <span>Reload Live Jobs</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {displayedJobs
                .filter((j) => providerFilter === 'all' || j.provider === providerFilter)
                .map((job, idx) => {
                  const cleanDesc = toPlainText(job.descriptionText || '');
                  return (
                    <div
                      key={job._id || `${job.provider}-${idx}`}
                      className="glass-card p-5 rounded-2xl flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-bold text-white text-base leading-snug">{job.title}</h3>
                            <p className="text-xs text-electric-400 font-semibold mt-0.5">{job.company}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {job._id && (
                              <button
                                type="button"
                                onClick={() => handleToggleSave(job)}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  job.isSaved
                                    ? 'bg-electric-600/25 text-electric-400 border-electric-500/40'
                                    : 'bg-space-900 text-slate-400 hover:text-white border-blue-500/20'
                                }`}
                                title={job.isSaved ? 'Saved' : 'Save Job'}
                              >
                                {job.isSaved ? (
                                  <BookmarkCheck className="w-4 h-4" />
                                ) : (
                                  <Bookmark className="w-4 h-4" />
                                )}
                              </button>
                            )}
                            {job._id && tab === 'discover' && (
                              <button
                                type="button"
                                onClick={() => handleDismiss(job._id)}
                                className="p-1.5 rounded-lg bg-space-900 text-slate-500 hover:text-rose-400 border border-blue-500/20"
                                title="Dismiss"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-space-900 text-slate-300 border border-blue-500/20 flex items-center gap-1">
                            <Globe className="w-3 h-3 text-electric-400" />
                            {job.location || 'Unspecified'}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-electric-950/80 text-electric-300 border border-electric-500/25 capitalize">
                            {job.workplaceType || 'unknown'}
                          </span>
                          {(job.salaryMin || job.salaryMax) && (
                            <span className="px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-500/25">
                              {job.salaryCurrency || '$'}
                              {job.salaryMin ? job.salaryMin.toLocaleString() : ''}
                              {job.salaryMax ? ` - ${job.salaryMax.toLocaleString()}` : ''}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 line-clamp-4 leading-relaxed whitespace-pre-line">
                          {cleanDesc || 'Click Match & Details or Apply Source to inspect full posting.'}
                        </p>

                        {Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {job.requiredSkills.slice(0, 6).map((s) => (
                              <span
                                key={s}
                                className="text-[10px] px-2 py-0.5 rounded bg-space-900 text-slate-300 border border-blue-500/15"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-space-800 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{job.attributionText}</span>
                          <a
                            href={job.applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-electric-400 hover:text-white font-semibold inline-flex items-center gap-1 shrink-0"
                          >
                            <span>Apply Official</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openMatchModal(job)}
                            className="py-2 px-3 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Match, Tailor & Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/cover-letter', { state: { job } })}
                            className="py-2 px-3 rounded-xl text-xs font-semibold text-electric-300 bg-electric-950/80 hover:bg-electric-900 border border-electric-500/30 flex items-center justify-center gap-1.5"
                          >
                            <FileSignature className="w-3.5 h-3.5" />
                            <span>Generate Cover Letter</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </>
      )}

      {/* Job Details, Match & Tailored Resume Modal */}
      {activeJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-space-950/85 backdrop-blur-md">
          <div className="glass-panel w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 space-y-5 border border-blue-500/35">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-space-800">
              <div>
                <h3 className="text-lg font-extrabold text-white">{activeJob.title}</h3>
                <p className="text-xs text-electric-400 font-semibold">
                  {activeJob.company} • {activeJob.location || 'Remote / Unspecified'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="p-1.5 rounded-xl bg-space-900 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean Plain-Text Full Job Description */}
            <div className="p-4 rounded-2xl bg-space-900/90 border border-blue-500/20 max-h-56 overflow-y-auto space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span>Full Job Description</span>
                <a
                  href={activeJob.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-electric-400 hover:text-white inline-flex items-center gap-1 normal-case"
                >
                  <span>Apply on Official Page</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                {toPlainText(activeJob.descriptionText || '') || 'No detailed description provided by source.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Compare Against Saved Resume
                </label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                >
                  {resumes.length === 0 ? (
                    <option value="">Create & save a resume in Builder first</option>
                  ) : (
                    resumes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.title}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <button
                type="button"
                onClick={handleRunMatch}
                disabled={matching || !selectedResumeId}
                className="py-2.5 px-4 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {matching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Analyze Compatibility</span>
              </button>
              <button
                type="button"
                onClick={handleTailorResume}
                disabled={tailoring || !selectedResumeId}
                className="py-2.5 px-4 rounded-xl text-xs font-bold text-emerald-300 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-500/35 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {tailoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                <span>Tailor Resume</span>
              </button>
            </div>

            {matchResult && (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-2xl bg-space-900/90 border border-blue-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                      Explainable Match Score
                    </span>
                    <div className="text-3xl font-black text-electric-400">
                      {matchResult.overallMatchScore}%
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-md">{matchResult.disclaimer}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(matchResult.criteriaBreakdown || {}).map(([key, item]) => (
                    <div key={key} className="p-3.5 rounded-xl bg-space-850 border border-blue-500/20 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white capitalize">
                          {key.replace(/([A-Z])/g, ' $1')} ({item.weight}%)
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-space-900 text-electric-300 border border-blue-500/25">
                          {item.status} • {item.score}/{item.weight}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">{item.explanation}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/25">
                    <strong className="text-emerald-300 block mb-1">Matching Skills</strong>
                    <p className="text-slate-200">{(matchResult.matchingSkills || []).join(', ') || 'None detected'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/25">
                    <strong className="text-amber-300 block mb-1">Missing / Unverified Skills</strong>
                    <p className="text-slate-200">{(matchResult.missingSkills || []).join(', ') || 'No major gaps'}</p>
                  </div>
                </div>
              </div>
            )}

            {tailoredVersion && (
              <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Tailored Version Created: {tailoredVersion.title}
                    </h4>
                    <p className="text-[11px] text-emerald-300">
                      Original resume preserved untouched. Download PDF or Word DOCX directly.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadResumePdf(tailoredVersion.tailoredData)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-white btn-3d flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadResumeDocx(tailoredVersion.tailoredData)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-space-800 border border-blue-500/30 flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> DOCX
                    </button>
                  </div>
                </div>

                {tailoredVersion.changeSummary?.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-slate-200 space-y-1">
                    {tailoredVersion.changeSummary.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                )}

                {tailoredVersion.validationWarnings?.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/30 text-[11px] text-amber-300">
                    {tailoredVersion.validationWarnings.join(' ')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Manual Job URL Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-space-950/85 backdrop-blur-md">
          <form
            onSubmit={handleImportUrl}
            className="glass-panel w-full max-w-lg rounded-2xl p-6 space-y-4 border border-blue-500/35"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Import External Job Posting</h3>
              <button type="button" onClick={() => setImportModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Safely import a public job URL into your private Saved Jobs list to match, tailor, or write a cover letter.
            </p>
            <input
              type="url"
              required
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="https://company.com/careers/role"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={importTitle}
                onChange={(e) => setImportTitle(e.target.value)}
                placeholder="Job Title (Optional)"
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              />
              <input
                type="text"
                value={importCompany}
                onChange={(e) => setImportCompany(e.target.value)}
                placeholder="Company Name (Optional)"
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>
            <textarea
              rows={4}
              value={importDesc}
              onChange={(e) => setImportDesc(e.target.value)}
              placeholder="Paste job description text if the site requires login..."
              className="w-full p-2.5 rounded-lg glass-input text-xs"
            />
            <button
              type="submit"
              disabled={importing}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-2"
            >
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Import & Save Job</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
