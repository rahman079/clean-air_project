const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { optimizeRoutes, assignRoute } = require('../controllers/routes.controller');

router.post('/optimize', authenticate, authorize('officer', 'admin'), optimizeRoutes);
router.post('/assign', authenticate, authorize('officer', 'admin'), assignRoute);

module.exports = router;
