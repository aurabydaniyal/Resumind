const express = require('express');
const {
  listVersions,
  getVersionById,
  updateVersion,
  deleteVersion
} = require('../controllers/resumeVersionController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', listVersions);
router.get('/:id', getVersionById);
router.patch('/:id', updateVersion);
router.delete('/:id', deleteVersion);

module.exports = router;
