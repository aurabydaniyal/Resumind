import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
  Users,
  Plus,
  Mail,
  Trash2,
  Search,
  CheckCircle2,
  HelpCircle,
  X,
  Loader2,
  AlertCircle
} from 'lucide-react';

export default function RecruitersPage() {
  const navigate = useNavigate();
  const [recruiters, setRecruiters] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('Technical Recruiter');
  const [email, setEmail] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('unverified');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    api
      .listRecruiters()
      .then((res) => setRecruiters(res?.data?.recruiters || []))
      .catch((err) => setError(err.message || 'Could not load recruiters.'))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createRecruiter({
        name,
        company,
        role,
        email,
        profileUrl,
        verificationStatus,
        notes
      });
      if (res?.data?.recruiter) {
        setRecruiters((prev) => [res.data.recruiter, ...prev]);
        setModalOpen(false);
        setName('');
        setCompany('');
        setEmail('');
        setProfileUrl('');
        setNotes('');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this recruiter contact?')) return;
    try {
      await api.deleteRecruiter(id);
      setRecruiters((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = recruiters.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.company.toLowerCase().includes(q) ||
      (r.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 radial-bg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-blue-500/15">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Recruiter Contacts CRM
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Organize verified hiring contacts and launch AI-assisted outreach emails.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-3d inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Recruiter</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by recruiter name, company, or email..."
          className="w-full pl-9 pr-3 py-2 rounded-xl glass-input text-xs"
        />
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
          <Users className="w-10 h-10 text-electric-400 mx-auto" />
          <h3 className="text-base font-bold text-white">No recruiter contacts saved</h3>
          <p className="text-xs text-slate-400">Add hiring managers or recruiters you are networking with.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((rec) => (
            <div key={rec._id} className="glass-card p-5 rounded-2xl flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">{rec.name}</h3>
                    <p className="text-xs text-electric-400 font-semibold">
                      {rec.role} @ {rec.company}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${
                      rec.verificationStatus === 'verified'
                        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {rec.verificationStatus === 'verified' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <HelpCircle className="w-3 h-3" />
                    )}
                    {rec.verificationStatus}
                  </span>
                </div>
                {rec.email && <p className="text-xs text-slate-300 break-all">{rec.email}</p>}
                {rec.notes && <p className="text-[11px] text-slate-400 line-clamp-2">{rec.notes}</p>}
              </div>

              <div className="pt-3 border-t border-space-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/emails', { state: { recruiter: rec } })}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white btn-3d flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Draft Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(rec._id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-400"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-space-950/85 backdrop-blur-md">
          <form onSubmit={handleCreate} className="glass-panel w-full max-w-md rounded-2xl p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Add Recruiter Contact</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contact Name"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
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
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Title / Role"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address (Optional)"
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            />
            <select
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-lg glass-input text-xs"
            >
              <option value="unverified">Unverified Contact</option>
              <option value="verified">Verified Contact</option>
            </select>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes..."
              className="w-full p-2.5 rounded-lg glass-input text-xs"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl text-xs font-bold text-white btn-3d">
              Save Recruiter
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
