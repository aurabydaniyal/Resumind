const express = require('express');
const {
  searchJobs,
  listSavedJobs,
  getJobById,
  saveJob,
  unsaveJob,
  dismissJob,
  importJobUrl,
  importJobsCsv,
  getProviderStatuses,
  listBoards,
  submitBoard
} = require('../controllers/jobController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.post('/search', searchJobs);
router.get('/', listSavedJobs);
router.get('/providers/status', getProviderStatuses);
router.get('/boards', listBoards);
router.post('/boards', submitBoard);
router.post('/import-url', importJobUrl);
router.post('/import-csv', importJobsCsv);
router.get('/:jobId', getJobById);
router.post('/:jobId/save', saveJob);
router.delete('/:jobId/save', unsaveJob);
router.post('/:jobId/dismiss', dismissJob);

module.exports = router;
