const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { analyzeImage } = require('../services/aiVisionService');
const { findDuplicate } = require('../services/duplicateDetectionService');
const cloudinary = require('../config/cloudinary');

// POST /api/complaints  (multipart: image + fields)
const createComplaint = asyncHandler(async (req, res) => {
  const { latitude, longitude, description, addressText } = req.body;
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'An image file is required' });
  }
  if (!latitude || !longitude) {
    return res.status(400).json({ success: false, message: 'latitude and longitude are required' });
  }

  // 1. AI vision analysis (category, confidence, severity, fake-image check)
  const analysis = await analyzeImage(req.file.buffer, req.file.mimetype);

  if (analysis.category === 'none' || analysis.looksFake) {
    return res.status(422).json({
      success: false,
      message: analysis.looksFake
        ? 'This image looks edited or not taken on-site. Please upload an original photo.'
        : 'No recognizable civic issue was detected in this image.',
      analysis
    });
  }

  // 2. Duplicate detection
  const duplicate = await findDuplicate({
    category: analysis.category,
    latitude: Number(latitude),
    longitude: Number(longitude)
  });

  if (duplicate) {
    await pool.query('INSERT IGNORE INTO complaint_support (complaint_id, user_id) VALUES (?, ?)', [
      duplicate.id,
      req.user.id
    ]);
    await pool.query('UPDATE complaints SET support_count = support_count + 1 WHERE id = ?', [duplicate.id]);
    return res.status(200).json({
      success: true,
      duplicate: true,
      message: 'This issue is already reported. Your support has been added to it.',
      data: { complaintId: duplicate.id }
    });
  }

  // 3. Upload image to Cloudinary
  const uploadResult = await cloudinary.uploadBuffer(req.file.buffer, 'complaints');

  // 4. Resolve ward by nearest ward center (simple demo logic)
  const [wards] = await pool.query('SELECT id, center_lat, center_lng FROM wards');
  let wardId = null;
  if (wards.length) {
    let best = null;
    let bestDist = Infinity;
    for (const w of wards) {
      const d = (w.center_lat - latitude) ** 2 + (w.center_lng - longitude) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = w.id;
      }
    }
    wardId = best;
  }

  // 5. Insert complaint + image
  const [result] = await pool.query(
    `INSERT INTO complaints
      (user_id, ward_id, category, description, ai_confidence, ai_severity, status, latitude, longitude, address_text)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
    [
      req.user.id, wardId, analysis.category, description || analysis.description,
      analysis.confidence, analysis.severity, latitude, longitude, addressText || null
    ]
  );

  await pool.query(
    'INSERT INTO complaint_images (complaint_id, image_url, is_primary) VALUES (?, ?, 1)',
    [result.insertId, uploadResult.url]
  );

  await pool.query(
    `INSERT INTO notifications (user_id, title, message, type, related_complaint_id)
     VALUES (?, 'Complaint submitted', 'Your complaint has been received and is pending review.', 'complaint_submitted', ?)`,
    [req.user.id, result.insertId]
  );

  res.status(201).json({
    success: true,
    message: 'Complaint submitted successfully',
    data: { complaintId: result.insertId, analysis, imageUrl: uploadResult.url }
  });
});

// GET /api/complaints/mine
const getMyComplaints = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*, ci.image_url FROM complaints c
     LEFT JOIN complaint_images ci ON ci.complaint_id = c.id AND ci.is_primary = 1
     WHERE c.user_id = ? ORDER BY c.created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

// GET /api/complaints  (officer/admin — filters via query params)
const getAllComplaints = asyncHandler(async (req, res) => {
  const { status, category, wardId, severity } = req.query;
  const conditions = [];
  const params = [];

  if (status) { conditions.push('c.status = ?'); params.push(status); }
  if (category) { conditions.push('c.category = ?'); params.push(category); }
  if (wardId) { conditions.push('c.ward_id = ?'); params.push(wardId); }
  if (severity) { conditions.push('c.ai_severity = ?'); params.push(severity); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT c.*, u.name AS reporter_name, ci.image_url FROM complaints c
     JOIN users u ON u.id = c.user_id
     LEFT JOIN complaint_images ci ON ci.complaint_id = c.id AND ci.is_primary = 1
     ${where} ORDER BY c.created_at DESC LIMIT 500`,
    params
  );
  res.json({ success: true, data: rows });
});

// GET /api/complaints/:id
const getComplaintById = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*, u.name AS reporter_name FROM complaints c JOIN users u ON u.id = c.user_id WHERE c.id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Complaint not found' });

  const [images] = await pool.query('SELECT image_url, is_primary FROM complaint_images WHERE complaint_id = ?', [req.params.id]);
  res.json({ success: true, data: { ...rows[0], images } });
});

// PATCH /api/complaints/:id/status  (officer/admin)
const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const valid = ['pending', 'under_review', 'team_assigned', 'resolved', 'rejected'];
  if (!valid.includes(status)) {
    return res.status(400).json({ success: false, message: `status must be one of: ${valid.join(', ')}` });
  }

  const [rows] = await pool.query('SELECT user_id FROM complaints WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ success: false, message: 'Complaint not found' });

  const resolvedAt = status === 'resolved' ? new Date() : null;
  await pool.query('UPDATE complaints SET status = ?, resolved_at = ? WHERE id = ?', [status, resolvedAt, req.params.id]);

  const notifType = { under_review: 'under_review', team_assigned: 'team_assigned', resolved: 'resolved' }[status];
  if (notifType) {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, related_complaint_id)
       VALUES (?, ?, ?, ?, ?)`,
      [rows[0].user_id, `Complaint ${status.replace('_', ' ')}`, `Your complaint status changed to "${status.replace('_', ' ')}".`, notifType, req.params.id]
    );
  }

  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, meta_json) VALUES (?, 'complaint.status.update', 'complaint', ?, ?)`,
    [req.user.id, req.params.id, JSON.stringify({ status })]
  );

  res.json({ success: true, message: 'Status updated' });
});

module.exports = { createComplaint, getMyComplaints, getAllComplaints, getComplaintById, updateComplaintStatus };
