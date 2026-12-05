# Resumind AI — Complete AI Job Assistant & Resume Studio

Resumind AI is a full-stack multi-user MERN + Groq AI SaaS platform engineered to help job seekers analyze resumes, build ATS-ready documents, generate tailored cover letters, discover live job openings across multiple job providers, and measure explainable job compatibility—without fabricating credentials or vacancies.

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

### 5. Multi-Tenant SaaS Controls & Workspace Safety
- **Saved Jobs & Tailored Versions**: Bookmark live vacancies, inspect clean readable job descriptions, and save tailored resume snapshots separately from master resumes.
- **Weekly Usage Quotas & Live Timer**: Tracks weekly limits (10 resume builds, 10 ATS analyses, 10 cover letters, 50 job searches on Free tier) with automatic 7-day reset and a live countdown modal when a limit reaches `0`.
- **Account Data Export & Deletion + Admin Console**: Full JSON workspace export, password-confirmed account deletion, configurable plans (`/pricing`), Legal pages (`/privacy`, `/terms`), and a role-gated `/admin` console.

---

## Repository Structure

```
ResumindAI/
├── resumindFrontend/   # React 18 + Vite + Tailwind CSS + Three.js + GSAP + @react-pdf/renderer + docx
│   ├── vercel.json     # SPA routing rewrites -> /index.html
│   └── README.md       # Frontend architecture notes
├── resumindBackend/    # Express.js + Dual-DB (MongoDB Atlas & Firebase Firestore) + Zod + Groq API
│   ├── vercel.json     # Serverless API routing -> /api/index.js
│   └── README.md       # Backend REST API notes
└── README.md           # Project overview & deployment guide
```

---

## Local Development Setup

### Prerequisites
- **Node.js v18+** and **npm v9+**
- **MongoDB Atlas** (`MONGODB_URI`) and/or **Firebase Cloud Firestore** (`FIREBASE_SERVICE_ACCOUNT_JSON` or individual service account keys) — dual-DB routing uses MongoDB primary for web, Firebase primary for Flutter/mobile, and mirrors writes across both with automatic failover.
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
- **Firebase Dual-DB Env Vars**: `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, optional `FIREBASE_DATABASE_ID`)
- **Database Sync Commands**:
  - `npm --prefix resumindBackend run db:status` — Inspect MongoDB Atlas & Firebase Firestore connection and document counts
  - `npm --prefix resumindBackend run sync:firebase` — Backfill existing MongoDB Atlas collections into Firebase Cloud Firestore
  - `npm --prefix resumindBackend run sync:both` — Bidirectional latest-wins sync between MongoDB Atlas and Firebase Firestore
- **Optional Backend Env Vars**: `ADMIN_EMAILS`, `CLIENT_URL`, `HIMALAYAS_API_KEY`, `JOBICY_API_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, `BILLING_PROVIDER`, `BILLING_SECRET_KEY`, `BILLING_WEBHOOK_SECRET`, `DUAL_DB_MIRROR_TIMEOUT_MS`
- **Required Frontend Env Var**: `VITE_API_BASE_URL` (pointing to your deployed backend `/api/v1`)
