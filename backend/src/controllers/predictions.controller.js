const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { generatePredictions } = require('../services/predictionService');

// GET /api/predictions  — latest predictions for all wards (heatmap + prediction panel)
const getPredictions = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, w.name AS ward_name, w.center_lat, w.center_lng FROM predictions p
     JOIN wards w ON w.id = p.ward_id
     WHERE p.predicted_for_date = CURDATE() + INTERVAL 1 DAY
     ORDER BY p.probability DESC`
  );
  res.json({ success: true, data: rows });
});

// POST /api/predictions/run  (officer/admin) — regenerate predictions on demand
const runPredictions = asyncHandler(async (req, res) => {
  const results = await generatePredictions();
  res.json({ success: true, message: `Generated ${results.length} predictions`, data: results });
});

module.exports = { getPredictions, runPredictions };
