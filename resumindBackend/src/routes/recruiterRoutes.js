const express = require('express');
const {
  createRecruiter,
  listRecruiters,
  getRecruiterById,
  updateRecruiter,
  deleteRecruiter
} = require('../controllers/recruiterController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.post('/', createRecruiter);
router.get('/', listRecruiters);
router.get('/:id', getRecruiterById);
router.patch('/:id', updateRecruiter);
router.delete('/:id', deleteRecruiter);

module.exports = router;
