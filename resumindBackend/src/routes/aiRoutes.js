const express = require('express');
const {
  analyzeResume,
  improveResume,
  parseResume,
  generateCoverLetter,
  matchJob,
  tailorResume,
  generateEmail
} = require('../controllers/aiController');
const { requireAuth } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Existing endpoints (preserved)
router.post('/analyze-resume', aiLimiter, requireAuth, analyzeResume);
router.post('/improve-resume', aiLimiter, requireAuth, improveResume);

// New v2.0 AI Suite endpoints
router.post('/parse-resume', aiLimiter, requireAuth, parseResume);
router.post('/generate-cover-letter', aiLimiter, requireAuth, generateCoverLetter);
router.post('/match-job', aiLimiter, requireAuth, matchJob);
router.post('/tailor-resume', aiLimiter, requireAuth, tailorResume);
router.post('/generate-email', aiLimiter, requireAuth, generateEmail);

module.exports = router;
