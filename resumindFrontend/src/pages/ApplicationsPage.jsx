import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  ClipboardList,
  Plus,
  Trash2,
  ExternalLink,
  Calendar,
  Clock,
  X,
  Loader2,
  AlertCircle
} from 'lucide-react';

const STATUSES = [
  'all',
  'saved',
  'preparing',
  'applied',
  'assessment',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'archived'
];

const BADGE_COLORS = {
  saved: 'bg-slate-800 text-slate-300 border-slate-600',
  preparing: 'bg-blue-950/70 text-electric-300 border-electric-500/35',
  applied: 'bg-indigo-950/70 text-indigo-300 border-indigo-500/35',
  assessment: 'bg-purple-950/70 text-purple-300 border-purple-500/35',
  interview: 'bg-amber-950/70 text-amber-300 border-amber-500/35',
  offer: 'bg-emerald-950/70 text-emerald-300 border-emerald-500/35',
  rejected: 'bg-rose-950/70 text-rose-300 border-rose-500/35',
  withdrawn: 'bg-slate-900 text-slate-400 border-slate-700',
  archived: 'bg-slate-900 text-slate-500 border-slate-800'
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('preparing');
  const [followUpAt, setFollowUpAt] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await api.listApplications();
      setApplications(res?.data?.applications || []);
    } catch (err) {
      setError(err.message || 'Could not load applications.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.createApplication({
        company,
        jobTitle,
        jobUrl,
        location,
        status,
        followUpAt: followUpAt || null,
        notes
      });
      if (res?.data?.application) {
        setApplications((prev) => [res.data.application, ...prev]);
        setModalOpen(false);
        setCompany('');
        setJobTitle('');
        setJobUrl('');
        setLocation('');
        setFollowUpAt('');
        setNotes('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (appId, nextStatus) => {
    try {
      const res = await api.updateApplication(appId, { status: nextStatus });
      if (res?.data?.application) {
        setApplications((prev) => prev.map((a) => (a._id === appId ? res.data.application : a)));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this application record?')) return;
    try {
      await api.deleteApplication(id);
      setApplications((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered =
    statusFilter === 'all' ? applications : applications.filter((a) => a.status === statusFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 radial-bg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-blue-500/15">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Application Pipeline Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Track stages explicitly with full status timeline history and follow-up dates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-3d inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Opportunity</span>
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all ${
              statusFilter === s
                ? 'bg-electric-600 text-white shadow-glass-glow'
                : 'bg-space-900 text-slate-400 hover:text-white border border-blue-500/15'
            }`}
          >
            {s} {s === 'all' ? `(${applications.length})` : ''}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-electric-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-10 rounded-2xl text-center space-y-3">
          <ClipboardList className="w-10 h-10 text-electric-400 mx-auto" />
          <h3 className="text-base font-bold text-white">No applications in this stage</h3>
          <p className="text-xs text-slate-400">
            Track opportunities from Job Discovery or click "Add Opportunity" above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => (
            <div key={app._id} className="glass-card p-5 rounded-2xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-white">{app.jobTitle}</h3>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                        BADGE_COLORS[app.status] || BADGE_COLORS.saved
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                  <p className="text-xs text-electric-400 font-semibold mt-0.5">
                    {app.company} {app.location ? `• ${app.location}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app._id, e.target.value)}
                    className="px-3 py-1.5 rounded-lg glass-input text-xs capitalize"
                  >
                    {STATUSES.filter((s) => s !== 'all').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {app.jobUrl && (
                    <a
                      href={app.jobUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-space-900 border border-blue-500/20 text-electric-400 hover:text-white"
                      title="Open Posting"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(app._id)}
                    className="p-2 rounded-lg bg-space-900 border border-blue-500/20 text-slate-400 hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {app.notes && <p className="text-xs text-slate-300 bg-space-900/70 p-3 rounded-xl">{app.notes}</p>}

              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-electric-400" />
                  Updated: {new Date(app.updatedAt).toLocaleDateString()}
                </span>
                {app.followUpAt && (
                  <span className="flex items-center gap-1 text-amber-300">
                    <Clock className="w-3.5 h-3.5" />
                    Follow-up: {new Date(app.followUpAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-space-950/85 backdrop-blur-md">
          <form onSubmit={handleCreate} className="glass-panel w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Add Job Application</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company Name"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <input
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Job Title"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-3 py-2 rounded-lg glass-input text-xs capitalize"
              >
                {STATUSES.filter((s) => s !== 'all').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
                className="px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location / Remote"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="Application URL (Optional)"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Interview notes or recruiter details..."
              className="w-full p-2.5 rounded-lg glass-input text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-white btn-3d"
            >
              {saving ? 'Saving...' : 'Save Application'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
