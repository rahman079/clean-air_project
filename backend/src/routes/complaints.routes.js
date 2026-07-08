const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createComplaint, getMyComplaints, getAllComplaints, getComplaintById, updateComplaintStatus
} = require('../controllers/complaints.controller');

router.post('/', authenticate, upload.single('image'), createComplaint);
router.get('/mine', authenticate, getMyComplaints);
router.get('/', authenticate, authorize('officer', 'admin'), getAllComplaints);
router.get('/:id', authenticate, getComplaintById);
router.patch('/:id/status', authenticate, authorize('officer', 'admin'), updateComplaintStatus);

module.exports = router;
