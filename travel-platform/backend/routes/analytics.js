const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getDashboardStats, getTripAnalytics, getSpendingInsights } = require('../controllers/analyticsController');

router.use(authenticate);

router.get('/dashboard', getDashboardStats);
router.get('/insights', getSpendingInsights);
router.get('/trip/:tripId', getTripAnalytics);

module.exports = router;
