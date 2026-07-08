const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const c = require('../controllers/admin.controller');

router.use(authenticate, authorize('admin'));
router.get('/users', c.listUsers);
router.patch('/users/:id/active', c.setUserActive);
router.get('/teams', c.listTeams);
router.post('/teams', c.createTeam);
router.get('/reports/complaints.csv', c.downloadComplaintsCsv);

module.exports = router;
