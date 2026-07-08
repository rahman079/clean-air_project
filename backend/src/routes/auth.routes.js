const express = require('express');
const router = express.Router();
const { register, login, me, updateProfile } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', authenticate, me);
router.put('/me', authenticate, updateProfile);

module.exports = router;
