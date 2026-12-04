# Resumind AI — Complete AI Job Assistant & Resume Studio

Resumind AI is a full-stack multi-user MERN + Groq AI SaaS platform engineered to help job seekers analyze resumes, build ATS-ready documents, generate tailored cover letters, discover live job openings across multiple job providers, measure explainable job compatibility, manage recruiter contacts, craft outreach emails, and track their application pipeline—without fabricating credentials or vacancies.

---

## Key Features

### 1. AI Resume Analyzer (100-Point Transparent Rubric)
- **Client-Side Document Parsing**: Extracts plain text from **PDF**, **DOCX**, and **TXT** files directly inside your browser using `pdfjs-dist` and `mammoth` (no raw files stored publicly).
- **6-Category Rubric Breakdown**: Scores resumes across Content & Relevance (`25`), Impact & Clarity (`20`), Skills Alignment (`20`), Structure & Readability (`15`), Completeness & Consistency (`10`), and Language & Grammar (`10`).
- **Actionable Upgrades**: Highlights evidence-backed strengths, prioritized critical/warning/tip fixes, missing job-description keywords, and before/after bullet rewrites.

### 2. 5-Template ATS Resume Builder Studio
- **AI Resume Import**: Upload an existing PDF/DOCX/TXT resume to auto-populate builder fields via Groq structured extraction, review, and edit.
- **Five Customizable A4 Templates**: **Modern**, **Executive**, **Creative**, **Classic**, and **Minimal** with a dynamic hex **Color Picker Popover** and true proportional A4 sheet preview on both desktop and mobile.
- **AI Career Coach**: Truthful bullet-point enhancement proposals and targeted follow-up metric questions without inventing experience.
- **Vector PDF & Word Export**: Export selectable-text `@react-pdf/renderer` A4 PDFs and ATS-friendly `.docx` files.

### 3. AI Cover Letter / Cover Page Studio
- **Resume-to-Cover-Letter Generation**: Upload a PDF/DOCX resume or choose a saved resume, pick tone (`Executive`, `Professional`, `Creative`, `Concise`), and generate a cover letter strictly grounded in your real resume facts.
- **Three A4 Cover Letter Templates**: **Modern**, **Executive**, and **Classic**, pairing dynamically with custom accent colors, live A4 preview, **Vector PDF**, and **Word `.docx`** export.

### 4. Multi-Provider Job Discovery & Explainable AI Matching
- **Live Permitted Job Sources**: Aggregates real openings from **Himalayas**, **RemoteOK**, **Jobicy**, **Arbeitnow**, and company ATS boards (**Greenhouse**, **Lever**, **Ashby**), plus **SSRF-protected manual URL import** and CSV import for external/custom listings.
- **Deterministic Weighted Match Engine (0–100%)**: Evaluates Required Skills (`35%`), Experience & Responsibilities (`25%`), Job Title Alignment (`15%`), Education & Certifications (`10%`), Preferred Skills (`10%`), and Location/Work Mode (`5%`), labeling each criterion (`Supported`, `Partially Supported`, `Not Evidenced`, `Not Applicable`).
- **Job-Tailored Resume Versions**: Generates separate tailored resume snapshots for specific job descriptions while keeping original resumes untouched and running factual validation warnings.

### 5. Complete Job-Search Workspace & Multi-Tenant SaaS Controls
- **Application Pipeline Tracker**: Explicit user-confirmed status progression (`saved`, `preparing`, `applied`, `assessment`, `interview`, `offer`, `rejected`, `withdrawn`, `archived`) with timeline logs and follow-up dates.
- **Recruiter CRM**: Organize contacts with `verified`/`unverified` labels and 1-click email drafting.
- **AI Email Assistant**: Draft application, outreach, follow-up, interview thank-you, networking, and status inquiry emails with copy, `mailto:`, and optional SMTP delivery.
- **Weekly Usage Quotas & Live Timer**: Tracks weekly limits (10 resume builds, 10 ATS analyses, 10 cover letters, 50 job searches, 25 email drafts on Free tier) with automatic 7-day reset and a live countdown modal when a limit reaches `0`.
- **Account Data Export & Deletion + Admin Console**: Full JSON workspace export, password-confirmed account deletion, configurable plans (`/pricing`), Legal pages (`/privacy`, `/terms`), and a role-gated `/admin` console.

---

## Repository Structure

```
ResumindAI/
├── resumindFrontend/   # React 18 + Vite + Tailwind CSS + Three.js + GSAP + @react-pdf/renderer + docx
│   ├── vercel.json     # SPA routing rewrites -> /index.html
│   └── README.md       # Frontend architecture notes
├── resumindBackend/    # Express.js + MongoDB Atlas + Mongoose + Zod + Groq API + Nodemailer
│   ├── vercel.json     # Serverless API routing -> /api/index.js
│   └── README.md       # Backend REST API notes
└── README.md           # Project overview & deployment guide
```

---

## Local Development Setup

### Prerequisites
- **Node.js v18+** and **npm v9+**
- **MongoDB Atlas** connection URI (`MONGODB_URI`)
- **Groq API Key** (`GROQ_API_KEY` from [https://console.groq.com/](https://console.groq.com/))

### 1. Backend Setup
```bash
cd resumindBackend
cp .env.example .env
# Set MONGODB_URI, JWT_SECRET, and GROQ_API_KEY in resumindBackend/.env
npm install
npm run dev
```
Run backend tests:
```bash
npm --prefix resumindBackend test
```

### 2. Frontend Setup
```bash
cd resumindFrontend
cp .env.example .env
# Ensure VITE_API_BASE_URL=http://localhost:5000/api/v1 (or your backend URL)
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

---

## Vercel Monorepo Deployment

Deploy `resumindBackend` and `resumindFrontend` as two Vercel projects from this repository (setting **Root Directory** to `resumindBackend` and `resumindFrontend` respectively):
- **Required Backend Env Vars**: `MONGODB_URI`, `JWT_SECRET`, `GROQ_API_KEY`, `FRONTEND_ORIGINS`
- **Optional Backend Env Vars**: `ADMIN_EMAILS`, `CLIENT_URL`, `HIMALAYAS_API_KEY`, `JOBICY_API_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, `BILLING_PROVIDER`, `BILLING_SECRET_KEY`, `BILLING_WEBHOOK_SECRET`
- **Required Frontend Env Var**: `VITE_API_BASE_URL` (pointing to your deployed backend `/api/v1`)
