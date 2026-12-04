const express = require('express');
const {
  getEmailStatus,
  createDraft,
  listDrafts,
  updateDraft,
  deleteDraft,
  sendDraft,
  listLogs
} = require('../controllers/emailController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/status', getEmailStatus);
router.post('/drafts', createDraft);
router.get('/drafts', listDrafts);
router.patch('/drafts/:id', updateDraft);
router.delete('/drafts/:id', deleteDraft);
router.post('/drafts/:id/send', sendDraft);
router.get('/logs', listLogs);

module.exports = router;
