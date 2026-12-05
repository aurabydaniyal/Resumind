const express = require('express');
const {
  getOverview,
  listUsers,
  updateUserStatus,
  listProviders,
  updateProvider,
  checkProviderHealth,
  listAdminPlans,
  updatePlan,
  toggleBoard,
  listAuditEvents,
  getDbStatus,
  syncDatabases
} = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/overview', getOverview);
router.get('/users', listUsers);
router.patch('/users/:userId/status', updateUserStatus);
router.get('/providers', listProviders);
router.patch('/providers/:providerId', updateProvider);
router.get('/provider-health', checkProviderHealth);
router.get('/plans', listAdminPlans);
router.patch('/plans/:planId', updatePlan);
router.patch('/boards/:boardId', toggleBoard);
router.get('/audit-events', listAuditEvents);
router.get('/db-status', getDbStatus);
router.post('/db-sync', syncDatabases);

module.exports = router;
