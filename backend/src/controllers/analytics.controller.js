const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const getDailyComplaints = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT DATE(created_at) AS day, COUNT(*) AS count
    FROM complaints WHERE created_at >= (NOW() - INTERVAL 30 DAY)
    GROUP BY DATE(created_at) ORDER BY day
  `);
  res.json({ success: true, data: rows });
});

const getWeeklyTrends = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT YEARWEEK(created_at, 1) AS week, category, COUNT(*) AS count
    FROM complaints WHERE created_at >= (NOW() - INTERVAL 12 WEEK)
    GROUP BY week, category ORDER BY week
  `);
  res.json({ success: true, data: rows });
});

const getResolutionTime = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT ward_id, AVG(TIMESTAMPDIFF(HOUR, created_at, resolved_at)) AS avg_hours
    FROM complaints WHERE status = 'resolved' AND resolved_at IS NOT NULL
    GROUP BY ward_id
  `);
  res.json({ success: true, data: rows });
});

const getWardPerformance = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT w.id AS ward_id, w.name AS ward_name,
      COUNT(c.id) AS total_complaints,
      SUM(c.status = 'resolved') AS resolved_count,
      ROUND(SUM(c.status = 'resolved') / NULLIF(COUNT(c.id),0) * 100, 1) AS resolution_rate
    FROM wards w LEFT JOIN complaints c ON c.ward_id = w.id
    GROUP BY w.id, w.name
  `);
  res.json({ success: true, data: rows });
});

const getPredictionAccuracy = asyncHandler(async (req, res) => {
  // Compares yesterday's "high/critical" predictions against actual complaints filed today, per ward+category.
  const [rows] = await pool.query(`
    SELECT p.ward_id, p.category, p.risk_level, p.probability,
      (SELECT COUNT(*) FROM complaints c
        WHERE c.ward_id = p.ward_id AND DATE(c.created_at) = p.predicted_for_date) AS actual_complaints
    FROM predictions p
    WHERE p.predicted_for_date <= CURDATE()
    ORDER BY p.predicted_for_date DESC LIMIT 100
  `);
  res.json({ success: true, data: rows });
});

const getPollutionTrend = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT DATE(created_at) AS day, COUNT(*) AS smoke_reports
    FROM complaints WHERE category = 'smoke' AND created_at >= (NOW() - INTERVAL 30 DAY)
    GROUP BY DATE(created_at) ORDER BY day
  `);
  res.json({ success: true, data: rows });
});

module.exports = {
  getDailyComplaints, getWeeklyTrends, getResolutionTime,
  getWardPerformance, getPredictionAccuracy, getPollutionTrend
};
