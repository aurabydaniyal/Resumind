const express = require('express');
const {
  getProfile,
  updateProfile,
  updatePreferences,
  exportAccountData,
  deleteAccount
} = require('../controllers/profileController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', getProfile);
router.patch('/', updateProfile);
router.patch('/preferences', updatePreferences);
router.get('/export', exportAccountData);
router.delete('/', deleteAccount);

module.exports = router;
