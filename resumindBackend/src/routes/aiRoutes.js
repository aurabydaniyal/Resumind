const express = require('express');
const {
  analyzeResume,
  improveResume,
  parseResume,
  generateCoverLetter,
  matchJob,
  tailorResume
} = require('../controllers/aiController');
const { requireAuth } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Core ATS Resume & Builder Coach
router.post('/analyze-resume', aiLimiter, requireAuth, analyzeResume);
router.post('/improve-resume', aiLimiter, requireAuth, improveResume);

// Structured Resume Import, Cover Letter Generation, Job Match & Tailoring
router.post('/parse-resume', aiLimiter, requireAuth, parseResume);
router.post('/generate-cover-letter', aiLimiter, requireAuth, generateCoverLetter);
router.post('/match-job', aiLimiter, requireAuth, matchJob);
router.post('/tailor-resume', aiLimiter, requireAuth, tailorResume);

module.exports = router;
