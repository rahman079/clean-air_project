const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { assignAndOptimize } = require('../services/routeOptimizationService');

// POST /api/routes/optimize  { teamIds?: number[] } — optimizes routes for
// all (or selected) cleaning teams against currently unresolved, high-priority complaints.
const optimizeRoutes = asyncHandler(async (req, res) => {
  const { teamIds } = req.body;

  const teamFilter = teamIds?.length ? 'WHERE id IN (?)' : '';
  const [teams] = await pool.query(
    `SELECT id, name, current_lat AS lat, current_lng AS lng FROM cleaning_teams ${teamFilter}`,
    teamIds?.length ? [teamIds] : []
  );

  const [complaints] = await pool.query(`
    SELECT id, latitude AS lat, longitude AS lng, ai_severity AS severity
    FROM complaints WHERE status IN ('pending','under_review')
    ORDER BY FIELD(ai_severity, 'critical','high','medium','low')
    LIMIT 60
  `);

  if (!teams.length) {
    return res.status(400).json({ success: false, message: 'No cleaning teams available' });
  }

  const routes = assignAndOptimize(teams, complaints);
  res.json({ success: true, data: routes });
});

// POST /api/routes/assign  { teamId, complaintIds: number[] } — commit a route as assignments
const assignRoute = asyncHandler(async (req, res) => {
  const { teamId, complaintIds } = req.body;
  if (!teamId || !complaintIds?.length) {
    return res.status(400).json({ success: false, message: 'teamId and complaintIds are required' });
  }

  const values = complaintIds.map((cid, idx) => [teamId, cid, req.user.id, idx + 1]);
  await pool.query(
    'INSERT INTO assignments (team_id, complaint_id, assigned_by, route_order) VALUES ?',
    [values]
  );
  await pool.query(
    `UPDATE complaints SET status = 'team_assigned' WHERE id IN (?)`,
    [complaintIds]
  );
  await pool.query(`UPDATE cleaning_teams SET status = 'on_route' WHERE id = ?`, [teamId]);

  res.json({ success: true, message: `Assigned ${complaintIds.length} stops to team ${teamId}` });
});

module.exports = { optimizeRoutes, assignRoute };
