const express = require('express');
const {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  addTimelineEntry,
  deleteApplication
} = require('../controllers/applicationController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.post('/', createApplication);
router.get('/', listApplications);
router.get('/:id', getApplicationById);
router.patch('/:id', updateApplication);
router.post('/:id/timeline', addTimelineEntry);
router.delete('/:id', deleteApplication);

module.exports = router;
