const express = require('express');
const {
  createCoverLetter,
  listCoverLetters,
  getCoverLetterById,
  updateCoverLetter,
  deleteCoverLetter
} = require('../controllers/coverLetterController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.post('/', createCoverLetter);
router.get('/', listCoverLetters);
router.get('/:id', getCoverLetterById);
router.patch('/:id', updateCoverLetter);
router.delete('/:id', deleteCoverLetter);

module.exports = router;
