const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/dashboard/summary
const getSummary = asyncHandler(async (req, res) => {
  const [[counts]] = await pool.query(`
    SELECT
      SUM(status = 'pending') AS pending,
      SUM(status = 'under_review') AS under_review,
      SUM(status = 'team_assigned') AS team_assigned,
      SUM(status = 'resolved') AS resolved,
      SUM(status = 'rejected') AS rejected,
      COUNT(*) AS total
    FROM complaints
  `);

  const [highRiskZones] = await pool.query(`
    SELECT p.ward_id, w.name AS ward_name, p.category, p.probability, p.risk_level
    FROM predictions p JOIN wards w ON w.id = p.ward_id
    WHERE p.predicted_for_date = CURDATE() + INTERVAL 1 DAY AND p.risk_level IN ('high','critical')
    ORDER BY p.probability DESC LIMIT 10
  `);

  const [recentComplaints] = await pool.query(`
    SELECT c.id, c.category, c.ai_severity, c.status, c.created_at, w.name AS ward_name
    FROM complaints c LEFT JOIN wards w ON w.id = c.ward_id
    ORDER BY c.created_at DESC LIMIT 10
  `);

  res.json({ success: true, data: { counts, highRiskZones, recentComplaints } });
});

// GET /api/dashboard/heatmap — complaints + predictions combined for map layers
const getHeatmap = asyncHandler(async (req, res) => {
  const [complaints] = await pool.query(`
    SELECT id, category, ai_severity AS severity, latitude, longitude, status
    FROM complaints WHERE status != 'resolved' AND status != 'rejected'
  `);

  const [predictions] = await pool.query(`
    SELECT p.ward_id, w.name AS ward_name, w.center_lat, w.center_lng, p.category, p.probability, p.risk_level
    FROM predictions p JOIN wards w ON w.id = p.ward_id
    WHERE p.predicted_for_date = CURDATE() + INTERVAL 1 DAY
  `);

  res.json({ success: true, data: { complaints, predictions } });
});

module.exports = { getSummary, getHeatmap };
