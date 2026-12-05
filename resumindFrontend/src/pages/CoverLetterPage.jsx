import React, { useState, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { extractTextFromFile } from '../services/documentParser';
import { downloadCoverLetterPdf } from '../components/coverletter/CoverLetterPdfDocument';
import { downloadCoverLetterDocx } from '../services/docxExporter';
import {
  COVER_LETTER_TEMPLATES,
  DEMO_COVER_LETTER_DATA,
  CoverLetterTemplatePreview
} from '../components/coverletter/CoverLetterTemplates';
import A4ResumeViewport from '../components/templates/A4ResumeViewport';
import ColorPickerPopover from '../components/templates/ColorPickerPopover';
import WeeklyLimitModal from '../components/WeeklyLimitModal';
import {
  FileText,
  UploadCloud,
  Sparkles,
  Save,
  Download,
  FileDown,
  Eye,
  Edit3,
  Loader2,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  FolderOpen,
  Timer
} from 'lucide-react';

const EMPTY_COVER_LETTER = {
  ...DEMO_COVER_LETTER_DATA,
  title: 'New Tailored Cover Letter',
  targetRole: '',
  companyName: '',
  hiringManager: 'Hiring Manager',
  senderInfo: {
    fullName: '',
    title: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    website: ''
  },
  recipientInfo: {
    name: 'Hiring Manager',
    title: '',
    company: '',
    location: ''
  },
  subjectLine: '',
  salutation: 'Dear Hiring Manager,',
  openingParagraph: '',
  bodyParagraphs: ['', ''],
  keyHighlights: [],
  closingParagraph: '',
  signOff: 'Sincerely,'
};

export default function CoverLetterPage() {
  const { user, updateQuota, refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const coverId = searchParams.get('id');

  const [coverLetter, setCoverLetter] = useState(EMPTY_COVER_LETTER);
  const [savedResumes, setSavedResumes] = useState([]);
  const [savedCoverLetters, setSavedCoverLetters] = useState([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  // Generation input state
  const [sourceMode, setSourceMode] = useState('upload'); // 'upload' | 'saved'
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [extractedResumeText, setExtractedResumeText] = useState('');
  const [extracting, setExtracting] = useState(false);

  const [targetRole, setTargetRole] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [hiringManager, setHiringManager] = useState('');
  const [tone, setTone] = useState('professional');
  const [jobDescription, setJobDescription] = useState('');
  const [jobId, setJobId] = useState(null);

  const [previewMode, setPreviewMode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [limitQuota, setLimitQuota] = useState(null);

  const quota = user?.weeklyQuota || {
    coverLettersLimit: 10,
    coverLettersUsed: 0,
    coverLettersRemaining: 10
  };

  useEffect(() => {
    refreshUser();
    async function loadInitial() {
      const [resumesRes, lettersRes] = await Promise.allSettled([
        api.listResumes(),
        api.listCoverLetters()
      ]);
      if (resumesRes.status === 'fulfilled') {
        const list = resumesRes.value?.data?.resumes || [];
        setSavedResumes(list);
        if (list.length > 0 && !selectedResumeId) {
          setSelectedResumeId(list[0]._id);
        }
      }
      if (lettersRes.status === 'fulfilled') {
        setSavedCoverLetters(lettersRes.value?.data?.coverLetters || []);
      }
    }
    loadInitial();
  }, [refreshUser]);

  // Load prefilled job context if navigated from JobsPage
  useEffect(() => {
    const job = location.state?.job;
    if (job) {
      setTargetRole(job.title || '');
      setCompanyName(job.company || '');
      setJobDescription(job.descriptionText || '');
      setJobId(job._id || null);
      if (savedResumes.length > 0) setSourceMode('saved');
    }
  }, [location.state, savedResumes.length]);

  // Load existing cover letter by URL ?id=
  useEffect(() => {
    if (!coverId) return;
    api
      .getCoverLetter(coverId)
      .then((res) => {
        if (res?.data?.coverLetter) {
          setCoverLetter(res.data.coverLetter);
          setTargetRole(res.data.coverLetter.targetRole || '');
          setCompanyName(res.data.coverLetter.companyName || '');
          setHiringManager(res.data.coverLetter.hiringManager || '');
          setTone(res.data.coverLetter.tone || 'professional');
        }
      })
      .catch((err) => setError(err.message || 'Could not load saved cover letter.'));
  }, [coverId]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadedFile(file);
    setExtracting(true);
    try {
      const text = await extractTextFromFile(file);
      if (!text || text.trim().length < 30) {
        throw new Error('Could not extract sufficient text from this file.');
      }
      setExtractedResumeText(text);
    } catch (err) {
      setError(err.message || 'Could not parse resume file.');
    } finally {
      setExtracting(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (quota.coverLettersRemaining <= 0) {
      setLimitModalOpen(true);
      return;
    }

    if (sourceMode === 'upload' && extractedResumeText.trim().length < 30) {
      setError('Please upload a PDF/DOCX/TXT resume first (or switch to Saved Resume).');
      return;
    }
    if (sourceMode === 'saved' && !selectedResumeId) {
      setError('Please select one of your saved resumes.');
      return;
    }

    setGenerating(true);
    try {
      const res = await api.generateCoverLetter({
        resumeText: sourceMode === 'upload' ? extractedResumeText : '',
        resumeId: sourceMode === 'saved' ? selectedResumeId : undefined,
        targetRole: targetRole.trim(),
        companyName: companyName.trim(),
        hiringManager: hiringManager.trim(),
        jobDescription: jobDescription.trim(),
        tone,
        selectedTemplate: coverLetter.selectedTemplate || 'modern',
        accentColor: coverLetter.accentColor || '#2563eb',
        jobId: jobId || undefined
      });

      if (res?.data?.quota) updateQuota(res.data.quota);
      if (res?.data?.coverLetter) {
        setCoverLetter(res.data.coverLetter);
        setMessage('Tailored cover letter crafted directly from your resume! Review or customize it below.');
        setPreviewMode(false);
      }
    } catch (err) {
      if (err.code === 'WEEKLY_LIMIT_REACHED' || err.status === 429) {
        if (err.quota) {
          updateQuota(err.quota);
          setLimitQuota(err.quota);
        }
        setLimitModalOpen(true);
      } else {
        setError(err.message || 'Cover letter generation failed.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (coverId) {
        const res = await api.updateCoverLetter(coverId, coverLetter);
        if (res?.data?.coverLetter) {
          setCoverLetter(res.data.coverLetter);
          setMessage('Cover letter updated successfully!');
        }
      } else {
        const res = await api.createCoverLetter(coverLetter);
        if (res?.data?.coverLetter?._id) {
          setSavedCoverLetters((prev) => [res.data.coverLetter, ...prev]);
          setSearchParams({ id: res.data.coverLetter._id }, { replace: true });
          setMessage('Cover letter saved to your library!');
        }
      }
    } catch (err) {
      setError(err.message || 'Could not save cover letter.');
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(''), 4000);
    }
  };

  const handleDeleteSaved = async (id) => {
    if (!window.confirm('Delete this saved cover letter?')) return;
    try {
      await api.deleteCoverLetter(id);
      setSavedCoverLetters((prev) => prev.filter((item) => item._id !== id));
      if (coverId === id) {
        setSearchParams({}, { replace: true });
        setCoverLetter(EMPTY_COVER_LETTER);
      }
    } catch (err) {
      setError(err.message || 'Delete failed.');
    }
  };

  const handlePdfExport = async () => {
    try {
      setExportingPdf(true);
      await downloadCoverLetterPdf(coverLetter);
    } catch (err) {
      setError(`PDF export failed: ${err.message}`);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDocxExport = async () => {
    try {
      setExportingDocx(true);
      await downloadCoverLetterDocx(coverLetter);
    } catch (err) {
      setError(`DOCX export failed: ${err.message}`);
    } finally {
      setExportingDocx(false);
    }
  };

  const updateBodyPara = (idx, val) => {
    setCoverLetter((prev) => {
      const next = [...(prev.bodyParagraphs || [])];
      next[idx] = val;
      return { ...prev, bodyParagraphs: next };
    });
  };

  const addBodyPara = () => {
    setCoverLetter((prev) => ({
      ...prev,
      bodyParagraphs: [...(prev.bodyParagraphs || []), '']
    }));
  };

  return (
    <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 radial-bg">
      <WeeklyLimitModal
        open={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        limitType="coverLetter"
        quota={limitQuota || user?.weeklyQuota}
      />

      {/* Top Controls Toolbar */}
      <div className="glass-panel p-3 sm:p-4 rounded-2xl space-y-3 lg:sticky lg:top-16 z-30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <input
              type="text"
              value={coverLetter.title}
              onChange={(e) => setCoverLetter({ ...coverLetter, title: e.target.value })}
              className="w-full sm:w-64 h-9 bg-space-900/90 border border-blue-500/30 rounded-xl px-3 text-xs sm:text-sm font-bold text-white focus:outline-none focus:border-electric-500"
              placeholder="Cover Letter Title"
            />
            <button
              type="button"
              onClick={() => setShowSavedDrawer((v) => !v)}
              className="h-9 px-3 rounded-xl bg-space-900 border border-blue-500/25 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-electric-400" />
              <span className="hidden sm:inline">Saved ({savedCoverLetters.length})</span>
              <span className="sm:hidden">{savedCoverLetters.length}</span>
            </button>
          </div>

          {/* Template Switcher Pills */}
          <div className="flex items-center gap-1 bg-space-900/90 p-1 rounded-xl border border-blue-500/20 text-xs overflow-x-auto no-scrollbar">
            {COVER_LETTER_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => setCoverLetter({ ...coverLetter, selectedTemplate: tmpl.id })}
                className={`h-7 px-3 rounded-lg font-semibold transition-all whitespace-nowrap flex items-center gap-1 ${
                  coverLetter.selectedTemplate === tmpl.id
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
        </div>

        {/* Single-line uniform actions */}
        <div className="grid grid-cols-5 lg:flex lg:items-center lg:justify-between gap-1.5 sm:gap-2 pt-2 border-t border-blue-500/15">
          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-300">
            <Timer className="w-3.5 h-3.5 text-electric-400" />
            <span>
              AI Cover Letters:{' '}
              <strong className={quota.coverLettersRemaining > 0 ? 'text-electric-400' : 'text-amber-400'}>
                {quota.coverLettersRemaining}/{quota.coverLettersLimit} left
              </strong>
            </span>
          </div>

          <div className="col-span-5 lg:col-auto grid grid-cols-5 lg:flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode(!previewMode)}
              className="lg:hidden h-9 px-2 rounded-xl text-[11px] font-semibold text-slate-200 bg-space-850 border border-blue-500/25 flex items-center justify-center gap-1 whitespace-nowrap"
            >
              {previewMode ? <Edit3 className="w-3.5 h-3.5 text-electric-400" /> : <Eye className="w-3.5 h-3.5 text-electric-400" />}
              <span>{previewMode ? 'Edit' : 'A4'}</span>
            </button>

            <ColorPickerPopover
              value={coverLetter.accentColor || '#2563eb'}
              onChange={(hex) => setCoverLetter({ ...coverLetter, accentColor: hex })}
              buttonClassName="w-full lg:w-auto h-9 px-2 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-semibold text-slate-200 bg-space-850 hover:bg-space-800 border border-blue-500/25 flex items-center justify-center gap-1.5 whitespace-nowrap"
            />

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="h-9 px-2 sm:px-4 rounded-xl text-[11px] sm:text-xs font-semibold text-white bg-space-800 hover:bg-space-700 border border-blue-500/30 flex items-center justify-center gap-1 whitespace-nowrap"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save</span>
            </button>

            <button
              type="button"
              onClick={handleDocxExport}
              disabled={exportingDocx}
              className="h-9 px-2 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-semibold text-slate-200 bg-space-850 hover:bg-space-800 border border-blue-500/25 flex items-center justify-center gap-1 whitespace-nowrap"
            >
              {exportingDocx ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5 text-electric-400" />}
              <span>DOCX</span>
            </button>

            <button
              type="button"
              onClick={handlePdfExport}
              disabled={exportingPdf}
              className="h-9 px-2 sm:px-4 rounded-xl text-[11px] sm:text-xs font-semibold text-white btn-3d flex items-center justify-center gap-1 whitespace-nowrap"
            >
              {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Saved Cover Letters Library Bar */}
      {showSavedDrawer && (
        <div className="glass-panel p-4 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              My Saved Cover Letters
            </h3>
            <button
              type="button"
              onClick={() => {
                setSearchParams({}, { replace: true });
                setCoverLetter(EMPTY_COVER_LETTER);
                setShowSavedDrawer(false);
              }}
              className="text-xs font-semibold text-electric-400 hover:text-white flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Start Blank
            </button>
          </div>

          {savedCoverLetters.length === 0 ? (
            <p className="text-xs text-slate-400">No saved cover letters yet. Generate and save one below.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedCoverLetters.map((item) => (
                <div
                  key={item._id}
                  className="p-3 rounded-xl bg-space-850 border border-blue-500/20 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSearchParams({ id: item._id });
                      setShowSavedDrawer(false);
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-xs font-bold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {item.companyName || item.targetRole || item.selectedTemplate}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(item._id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {message && (
        <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: AI Upload-to-Cover-Letter Generator + Full Editor */}
        <div className={`lg:col-span-6 space-y-5 ${previewMode ? 'hidden lg:block' : 'block'}`}>
          {/* AI Resume-to-Cover-Letter Generator Card */}
          <form onSubmit={handleGenerate} className="glass-panel p-5 rounded-2xl space-y-4 border border-electric-500/30">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-electric-600/25 border border-electric-500/40 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-electric-400" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">AI Cover Letter Generator</h2>
                  <p className="text-[11px] text-slate-400">
                    Upload your resume or pick a saved one to craft a faithful cover letter
                  </p>
                </div>
              </div>
              <span className="lg:hidden text-[11px] font-semibold text-electric-400">
                {quota.coverLettersRemaining}/{quota.coverLettersLimit} left
              </span>
            </div>

            {/* Source Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-space-900 border border-blue-500/20 text-xs">
              <button
                type="button"
                onClick={() => setSourceMode('upload')}
                className={`py-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  sourceMode === 'upload' ? 'bg-electric-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload Resume</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('saved')}
                className={`py-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  sourceMode === 'saved' ? 'bg-electric-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Saved Resume ({savedResumes.length})</span>
              </button>
            </div>

            {sourceMode === 'upload' ? (
              <label
                htmlFor="cover-resume-upload"
                className="border-2 border-dashed border-blue-500/30 hover:border-electric-400 rounded-xl p-4 flex items-center gap-3 cursor-pointer bg-space-900/50 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-electric-600/20 flex items-center justify-center shrink-0">
                  {extracting ? (
                    <Loader2 className="w-5 h-5 text-electric-400 animate-spin" />
                  ) : (
                    <UploadCloud className="w-5 h-5 text-electric-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {extracting
                      ? 'Parsing document in your browser...'
                      : uploadedFile
                      ? `${uploadedFile.name} (${extractedResumeText.length} chars ready)`
                      : 'Tap to upload PDF, DOCX, or TXT Resume'}
                  </p>
                  <p className="text-[11px] text-slate-400">Processed privately in your browser • Max 10MB</p>
                </div>
                <input
                  id="cover-resume-upload"
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleResumeUpload}
                  className="hidden"
                />
              </label>
            ) : (
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Select Saved Resume Source
                </label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                >
                  {savedResumes.length === 0 ? (
                    <option value="">No saved resumes yet — upload one instead</option>
                  ) : (
                    savedResumes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.title} {r.targetRole ? `(${r.targetRole})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Target Role</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Senior Full Stack Engineer"
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Company Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Technologies"
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Hiring Manager (Optional)</label>
                <input
                  type="text"
                  value={hiringManager}
                  onChange={(e) => setHiringManager(e.target.value)}
                  placeholder="Sarah Jenkins"
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Writing Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                >
                  <option value="professional">Balanced Professional</option>
                  <option value="executive">Executive Leadership</option>
                  <option value="creative">Modern & Dynamic</option>
                  <option value="concise">Short & Direct</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Target Job Description (Optional — aligns keywords truthfully)
              </label>
              <textarea
                rows={2}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste job requirements here for laser-focused tailoring..."
                className="w-full p-2.5 rounded-lg glass-input text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={generating || extracting}
              className="w-full py-3 rounded-xl text-xs font-bold text-white btn-3d flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Crafting Tailored Cover Letter from Resume...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Cover Letter from Resume</span>
                </>
              )}
            </button>
          </form>

          {/* Detailed Customization Editor */}
          <div className="glass-panel p-5 rounded-2xl space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white border-b border-blue-500/15 pb-2">
              Customize Cover Page Content
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Your Full Name</label>
                <input
                  type="text"
                  value={coverLetter.senderInfo?.fullName || ''}
                  onChange={(e) =>
                    setCoverLetter({
                      ...coverLetter,
                      senderInfo: { ...coverLetter.senderInfo, fullName: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Your Headline / Title</label>
                <input
                  type="text"
                  value={coverLetter.senderInfo?.title || ''}
                  onChange={(e) =>
                    setCoverLetter({
                      ...coverLetter,
                      senderInfo: { ...coverLetter.senderInfo, title: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Email</label>
                <input
                  type="text"
                  value={coverLetter.senderInfo?.email || ''}
                  onChange={(e) =>
                    setCoverLetter({
                      ...coverLetter,
                      senderInfo: { ...coverLetter.senderInfo, email: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Recipient / Company</label>
                <input
                  type="text"
                  value={coverLetter.recipientInfo?.company || ''}
                  onChange={(e) =>
                    setCoverLetter({
                      ...coverLetter,
                      companyName: e.target.value,
                      recipientInfo: { ...coverLetter.recipientInfo, company: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Subject Line</label>
                <input
                  type="text"
                  value={coverLetter.subjectLine || ''}
                  onChange={(e) => setCoverLetter({ ...coverLetter, subjectLine: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Opening Hook</label>
                <textarea
                  rows={3}
                  value={coverLetter.openingParagraph || ''}
                  onChange={(e) => setCoverLetter({ ...coverLetter, openingParagraph: e.target.value })}
                  className="w-full p-2.5 rounded-lg glass-input text-xs leading-relaxed"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-slate-400">Body Paragraphs</label>
                  <button
                    type="button"
                    onClick={addBodyPara}
                    className="text-electric-400 hover:text-white font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Paragraph
                  </button>
                </div>
                {(coverLetter.bodyParagraphs || []).map((para, idx) => (
                  <textarea
                    key={idx}
                    rows={3}
                    value={para}
                    onChange={(e) => updateBodyPara(idx, e.target.value)}
                    className="w-full p-2.5 rounded-lg glass-input text-xs leading-relaxed"
                  />
                ))}
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Key Highlights Callout (one bullet per line)
                </label>
                <textarea
                  rows={3}
                  value={(coverLetter.keyHighlights || []).join('\n')}
                  onChange={(e) =>
                    setCoverLetter({
                      ...coverLetter,
                      keyHighlights: e.target.value.split('\n')
                    })
                  }
                  className="w-full p-2.5 rounded-lg glass-input text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Closing Call-to-Action</label>
                <textarea
                  rows={2}
                  value={coverLetter.closingParagraph || ''}
                  onChange={(e) => setCoverLetter({ ...coverLetter, closingParagraph: e.target.value })}
                  className="w-full p-2.5 rounded-lg glass-input text-xs leading-relaxed"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Proportional A4 Cover Page Preview */}
        <div className={`lg:col-span-6 lg:sticky lg:top-28 ${previewMode ? 'block' : 'hidden lg:block'}`}>
          <div className="glass-panel p-3 sm:p-5 rounded-2xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-3 pb-2 border-b border-space-800">
              <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Eye className="w-3.5 h-3.5 text-electric-400" />
                <span>A4 Cover Page Live Preview</span>
              </span>
              <span className="capitalize font-medium text-electric-400 bg-space-900 px-2.5 py-0.5 rounded border border-blue-500/20">
                {coverLetter.selectedTemplate || 'modern'} Template
              </span>
            </div>

            <A4ResumeViewport>
              <CoverLetterTemplatePreview data={coverLetter} />
            </A4ResumeViewport>
          </div>
        </div>
      </div>
    </div>
  );
}
