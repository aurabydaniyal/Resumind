const express = require('express');
const {
  listPlans,
  getUsage,
  getSubscription,
  createCheckout
} = require('../controllers/saasController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/plans', listPlans);
router.get('/usage', requireAuth, getUsage);
router.get('/billing/subscription', requireAuth, getSubscription);
router.post('/billing/checkout', requireAuth, createCheckout);

module.exports = router;
