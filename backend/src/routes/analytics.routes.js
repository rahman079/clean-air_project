const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const c = require('../controllers/analytics.controller');

router.use(authenticate, authorize('officer', 'admin'));
router.get('/daily-complaints', c.getDailyComplaints);
router.get('/weekly-trends', c.getWeeklyTrends);
router.get('/resolution-time', c.getResolutionTime);
router.get('/ward-performance', c.getWardPerformance);
router.get('/prediction-accuracy', c.getPredictionAccuracy);
router.get('/pollution-trend', c.getPollutionTrend);

module.exports = router;
