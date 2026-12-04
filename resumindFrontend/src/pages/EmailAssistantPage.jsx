import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Mail,
  Sparkles,
  Save,
  Copy,
  Check,
  Send,
  Trash2,
  Loader2,
  AlertCircle,
  ExternalLink
} from 'lucide-react';

export default function EmailAssistantPage() {
  const { updateQuota, refreshUser } = useAuth();
  const location = useLocation();

  const [emailType, setEmailType] = useState('application');
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [recruiterName, setRecruiterName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [notes, setNotes] = useState('');

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [activeDraftId, setActiveDraftId] = useState(null);

  const [drafts, setDrafts] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    refreshUser();
    Promise.allSettled([api.listResumes(), api.listEmailDrafts(), api.getEmailStatus()]).then(
      ([resRes, draftsRes, statusRes]) => {
        if (resRes.status === 'fulfilled') {
          const list = resRes.value?.data?.resumes || [];
          setResumes(list);
          if (list.length > 0) setSelectedResumeId(list[0]._id);
        }
        if (draftsRes.status === 'fulfilled') setDrafts(draftsRes.value?.data?.drafts || []);
        if (statusRes.status === 'fulfilled') setSmtpConfigured(Boolean(statusRes.value?.data?.smtpConfigured));
      }
    );
  }, [refreshUser]);

  useEffect(() => {
    const rec = location.state?.recruiter;
    if (rec) {
      setRecruiterName(rec.name || '');
      setRecipientEmail(rec.email || '');
      setCompanyName(rec.company || '');
      setEmailType('recruiter_intro');
    }
  }, [location.state]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError('');
    setNotice('');
    try {
      const res = await api.generateEmail({
        emailType,
        resumeId: selectedResumeId || undefined,
        recruiterName,
        companyName,
        jobTitle,
        notes
      });
      if (res?.data?.quota) updateQuota(res.data.quota);
      if (res?.data?.draft) {
        setSubject(res.data.draft.subject);
        setBody(res.data.draft.body);
        setActiveDraftId(null);
      }
    } catch (err) {
      setError(err.message || 'Email draft generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!subject.trim() || !body.trim()) {
      setError('Subject and email body are required to save a draft.');
      return null;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        emailType,
        recipientName: recruiterName,
        recipientEmail,
        subject,
        body
      };
      let saved;
      if (activeDraftId) {
        const res = await api.updateEmailDraft(activeDraftId, payload);
        saved = res?.data?.draft;
        setDrafts((prev) => prev.map((d) => (d._id === saved._id ? saved : d)));
      } else {
        const res = await api.createEmailDraft(payload);
        saved = res?.data?.draft;
        setActiveDraftId(saved._id);
        setDrafts((prev) => [saved, ...prev]);
      }
      setNotice('Email draft saved!');
      setTimeout(() => setNotice(''), 3000);
      return saved;
    } catch (err) {
      setError(err.message || 'Could not save draft.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSendSmtp = async () => {
    if (!recipientEmail.trim()) {
      setError('Please enter a recipient email address first.');
      return;
    }
    if (!window.confirm(`Send this email to ${recipientEmail} now?`)) return;
    setSending(true);
    setError('');
    try {
      let draftId = activeDraftId;
      if (!draftId) {
        const saved = await handleSaveDraft();
        draftId = saved?._id;
      }
      if (!draftId) return;
      await api.sendEmailDraft(draftId);
      setNotice('Email confirmed delivered via SMTP!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteDraft = async (id) => {
    try {
      await api.deleteEmailDraft(id);
      setDrafts((prev) => prev.filter((d) => d._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 radial-bg">
      <div className="pb-5 border-b border-blue-500/15">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          AI Career Email Assistant
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Craft tailored application cover emails, recruiter outreach, and interview thank-you messages.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: AI Email Prompt Config */}
        <form onSubmit={handleGenerate} className="lg:col-span-5 glass-panel p-5 rounded-2xl space-y-3.5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-electric-400" />
            <span>Draft Context</span>
          </h2>

          <div className="text-xs space-y-3">
            <div>
              <label className="block text-slate-400 mb-1">Email Purpose</label>
              <select
                value={emailType}
                onChange={(e) => setEmailType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              >
                <option value="application">Job Application Email</option>
                <option value="recruiter_intro">Recruiter Introduction</option>
                <option value="follow_up">Application Follow-Up</option>
                <option value="interview_thank_you">Interview Thank-You</option>
                <option value="networking">Networking Message</option>
                <option value="status_inquiry">Application Status Inquiry</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Ground Using Saved Resume</label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              >
                <option value="">None (Use general background)</option>
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                placeholder="Recipient Name"
                className="px-3 py-2 rounded-lg glass-input text-xs"
              />
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="Recipient Email"
                className="px-3 py-2 rounded-lg glass-input text-xs"
              />
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Company Name"
                className="px-3 py-2 rounded-lg glass-input text-xs"
              />
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Target Role"
                className="px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>

            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional talking points or interview highlights..."
              className="w-full p-2.5 rounded-lg glass-input text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-2"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Generate AI Email Draft</span>
          </button>
        </form>

        {/* Right: Editable Draft Composer & Actions */}
        <div className="lg:col-span-7 glass-panel p-5 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-electric-400" />
              <span>Editable Draft Composer</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!body}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-space-850 border border-blue-500/25 flex items-center gap-1 disabled:opacity-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <a
                href={`mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-electric-300 bg-electric-950/70 border border-electric-500/30 flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Mail App</span>
              </a>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={saving}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-space-800 border border-blue-500/30 flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
              {smtpConfigured && (
                <button
                  type="button"
                  onClick={handleSendSmtp}
                  disabled={sending}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-white btn-3d flex items-center gap-1"
                >
                  {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Send SMTP</span>
                </button>
              )}
            </div>
          </div>

          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Email Subject Line"
            className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs font-semibold"
          />
          <textarea
            rows={11}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Your generated email will appear here for review and editing..."
            className="w-full p-3.5 rounded-xl glass-input text-xs leading-relaxed"
          />
        </div>
      </div>

      {/* Saved Drafts List */}
      {drafts.length > 0 && (
        <div className="glass-panel p-5 rounded-2xl space-y-3">
          <h3 className="text-sm font-bold text-white">Saved Email Drafts ({drafts.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {drafts.map((d) => (
              <div
                key={d._id}
                className="p-3.5 rounded-xl bg-space-850 border border-blue-500/20 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveDraftId(d._id);
                    setSubject(d.subject);
                    setBody(d.body);
                    setRecipientEmail(d.recipientEmail || '');
                    setRecruiterName(d.recipientName || '');
                  }}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-xs font-bold text-white truncate">{d.subject}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {d.recipientEmail || d.emailType} • Status: {d.status}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteDraft(d._id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
