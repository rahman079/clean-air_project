const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { getPredictions, runPredictions } = require('../controllers/predictions.controller');

router.get('/', authenticate, getPredictions);
router.post('/run', authenticate, authorize('officer', 'admin'), runPredictions);

module.exports = router;
