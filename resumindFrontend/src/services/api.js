function normalizeBaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return 'http://localhost:5000/api/v1';
  }
  let clean = rawUrl.trim().replace(/\/+$/, '');
  clean = clean.replace(/\/health$/, '');
  if (!clean.endsWith('/api/v1')) {
    clean = `${clean}/api/v1`;
  }
  return clean;
}

function resolveBaseUrl() {
  if (typeof __APP_API_URL__ !== 'undefined' && __APP_API_URL__) {
    return normalizeBaseUrl(__APP_API_URL__);
  }
  const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const candidate =
    metaEnv.VITE_API_BASE_URL ||
    metaEnv.API_BASE_URL ||
    metaEnv.VITE_BACKEND_URL ||
    metaEnv.BACKEND_URL ||
    '';

  return normalizeBaseUrl(candidate);
}

const BASE_URL = resolveBaseUrl();

function getToken() {
  return localStorage.getItem('resumind_token');
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('resumind_token', token);
  } else {
    localStorage.removeItem('resumind_token');
  }
}

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMessage = data?.error || `Request failed with status ${response.status}`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.details = data?.details;
      error.code = data?.code;
      error.limitType = data?.limitType;
      error.quota = data?.quota;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      const connectionError = new Error(
        'Unable to reach the service right now. Please check your internet connection and try again.'
      );
      connectionError.status = 503;
      throw connectionError;
    }
    throw err;
  }
}

export const api = {
  getHealth: () => request('/health'),

  // Auth
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),
  forgotPassword: (payload) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  verifyEmail: (payload) =>
    request('/auth/verify-email', { method: 'POST', body: JSON.stringify(payload) }),

  // Resumes CRUD (preserved)
  listResumes: () => request('/resumes'),
  getResume: (id) => request(`/resumes/${id}`),
  createResume: (payload) =>
    request('/resumes', { method: 'POST', body: JSON.stringify(payload) }),
  updateResume: (id, payload) =>
    request(`/resumes/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteResume: (id) =>
    request(`/resumes/${id}`, { method: 'DELETE' }),

  // Resume Tailored Versions
  listResumeVersions: () => request('/resume-versions'),
  getResumeVersion: (id) => request(`/resume-versions/${id}`),
  updateResumeVersion: (id, payload) =>
    request(`/resume-versions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteResumeVersion: (id) =>
    request(`/resume-versions/${id}`, { method: 'DELETE' }),

  // AI Endpoints
  analyzeResume: (payload) =>
    request('/ai/analyze-resume', { method: 'POST', body: JSON.stringify(payload) }),
  improveResume: (payload) =>
    request('/ai/improve-resume', { method: 'POST', body: JSON.stringify(payload) }),
  parseResume: (payload) =>
    request('/ai/parse-resume', { method: 'POST', body: JSON.stringify(payload) }),
  generateCoverLetter: (payload) =>
    request('/ai/generate-cover-letter', { method: 'POST', body: JSON.stringify(payload) }),
  matchJob: (payload) =>
    request('/ai/match-job', { method: 'POST', body: JSON.stringify(payload) }),
  tailorResume: (payload) =>
    request('/ai/tailor-resume', { method: 'POST', body: JSON.stringify(payload) }),
  generateEmail: (payload) =>
    request('/ai/generate-email', { method: 'POST', body: JSON.stringify(payload) }),

  // Analyses History (preserved)
  listAnalyses: () => request('/analyses'),
  getAnalysis: (id) => request(`/analyses/${id}`),
  deleteAnalysis: (id) =>
    request(`/analyses/${id}`, { method: 'DELETE' }),

  // Cover Letters CRUD
  listCoverLetters: () => request('/cover-letters'),
  getCoverLetter: (id) => request(`/cover-letters/${id}`),
  createCoverLetter: (payload) =>
    request('/cover-letters', { method: 'POST', body: JSON.stringify(payload) }),
  updateCoverLetter: (id, payload) =>
    request(`/cover-letters/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCoverLetter: (id) =>
    request(`/cover-letters/${id}`, { method: 'DELETE' }),

  // Job Discovery & Aggregation
  searchJobs: (payload) =>
    request('/jobs/search', { method: 'POST', body: JSON.stringify(payload) }),
  listSavedJobs: () => request('/jobs'),
  getJob: (jobId) => request(`/jobs/${jobId}`),
  saveJob: (jobId) => request(`/jobs/${jobId}/save`, { method: 'POST' }),
  unsaveJob: (jobId) => request(`/jobs/${jobId}/save`, { method: 'DELETE' }),
  dismissJob: (jobId) => request(`/jobs/${jobId}/dismiss`, { method: 'POST' }),
  importJobUrl: (payload) =>
    request('/jobs/import-url', { method: 'POST', body: JSON.stringify(payload) }),
  importJobsCsv: (payload) =>
    request('/jobs/import-csv', { method: 'POST', body: JSON.stringify(payload) }),
  getProviderStatus: () => request('/jobs/providers/status'),
  listCompanyBoards: () => request('/jobs/boards'),
  addCompanyBoard: (payload) =>
    request('/jobs/boards', { method: 'POST', body: JSON.stringify(payload) }),

  // Recruiters CRM
  listRecruiters: (company = '') =>
    request(`/recruiters${company ? `?company=${encodeURIComponent(company)}` : ''}`),
  createRecruiter: (payload) =>
    request('/recruiters', { method: 'POST', body: JSON.stringify(payload) }),
  updateRecruiter: (id, payload) =>
    request(`/recruiters/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteRecruiter: (id) =>
    request(`/recruiters/${id}`, { method: 'DELETE' }),

  // Application Tracker
  listApplications: () => request('/applications'),
  createApplication: (payload) =>
    request('/applications', { method: 'POST', body: JSON.stringify(payload) }),
  updateApplication: (id, payload) =>
    request(`/applications/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  addApplicationTimeline: (id, payload) =>
    request(`/applications/${id}/timeline`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteApplication: (id) =>
    request(`/applications/${id}`, { method: 'DELETE' }),

  // Email Assistant
  getEmailStatus: () => request('/email/status'),
  listEmailDrafts: () => request('/email/drafts'),
  createEmailDraft: (payload) =>
    request('/email/drafts', { method: 'POST', body: JSON.stringify(payload) }),
  updateEmailDraft: (id, payload) =>
    request(`/email/drafts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteEmailDraft: (id) =>
    request(`/email/drafts/${id}`, { method: 'DELETE' }),
  sendEmailDraft: (id) =>
    request(`/email/drafts/${id}/send`, { method: 'POST' }),
  listEmailLogs: () => request('/email/logs'),

  // Profile, Preferences & SaaS
  getProfile: () => request('/profile'),
  updateProfile: (payload) =>
    request('/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  updatePreferences: (payload) =>
    request('/profile/preferences', { method: 'PATCH', body: JSON.stringify(payload) }),
  exportAccountData: () => request('/profile/export'),
  deleteAccount: (password) =>
    request('/profile', { method: 'DELETE', body: JSON.stringify({ password }) }),
  getPlans: () => request('/plans'),
  getUsage: () => request('/usage'),
  getSubscription: () => request('/billing/subscription'),
  startCheckout: (planSlug) =>
    request('/billing/checkout', { method: 'POST', body: JSON.stringify({ planSlug }) }),

  // Admin Portal
  adminOverview: () => request('/admin/overview'),
  adminListUsers: () => request('/admin/users'),
  adminUpdateUser: (userId, payload) =>
    request(`/admin/users/${userId}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminListProviders: () => request('/admin/providers'),
  adminToggleProvider: (providerId, enabled) =>
    request(`/admin/providers/${providerId}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  adminCheckProviderHealth: () => request('/admin/provider-health'),
  adminListPlans: () => request('/admin/plans'),
  adminUpdatePlan: (planId, payload) =>
    request(`/admin/plans/${planId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminToggleBoard: (boardId, enabled) =>
    request(`/admin/boards/${boardId}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  adminAuditEvents: () => request('/admin/audit-events')
};
