const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { getSummary, getHeatmap } = require('../controllers/dashboard.controller');

router.get('/summary', authenticate, authorize('officer', 'admin'), getSummary);
router.get('/heatmap', authenticate, getHeatmap); // citizens can also view the public heatmap

module.exports = router;
