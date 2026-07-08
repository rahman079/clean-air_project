const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
// CSV is built manually below (no extra dependency needed)

const listUsers = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, email, role, ward_id, is_active, created_at FROM users ORDER BY created_at DESC');
  res.json({ success: true, data: rows });
});

const setUserActive = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, req.params.id]);
  res.json({ success: true, message: 'User status updated' });
});

const listTeams = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM cleaning_teams ORDER BY id');
  res.json({ success: true, data: rows });
});

const createTeam = asyncHandler(async (req, res) => {
  const { name, vehicleNumber, capacityKg, wardId, lat, lng } = req.body;
  const [result] = await pool.query(
    'INSERT INTO cleaning_teams (name, vehicle_number, capacity_kg, ward_id, current_lat, current_lng) VALUES (?, ?, ?, ?, ?, ?)',
    [name, vehicleNumber || null, capacityKg || null, wardId || null, lat || null, lng || null]
  );
  res.status(201).json({ success: true, data: { id: result.insertId } });
});

// GET /api/admin/reports/complaints.csv — simple CSV export, no external dependency
const downloadComplaintsCsv = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.category, c.ai_severity, c.status, c.support_count, c.latitude, c.longitude,
            c.created_at, c.resolved_at, u.name AS reporter, w.name AS ward
     FROM complaints c JOIN users u ON u.id = c.user_id LEFT JOIN wards w ON w.id = c.ward_id
     ORDER BY c.created_at DESC`
  );

  const header = Object.keys(rows[0] || { id: '', category: '' }).join(',');
  const body = rows
    .map((r) => Object.values(r).map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="complaints_report.csv"');
  res.send(`${header}\n${body}`);
});

module.exports = { listUsers, setUserActive, listTeams, createTeam, downloadComplaintsCsv };
