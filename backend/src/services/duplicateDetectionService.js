/**
 * Duplicate Detection Service
 * Flags a new complaint as a likely duplicate if an existing, unresolved
 * complaint of the same category exists within ~60 meters and the last 14 days.
 * Uses the Haversine formula on lat/lng (no external geo dependency needed).
 */
const { pool } = require('../config/db');

const DUPLICATE_RADIUS_METERS = 60;
const DUPLICATE_WINDOW_DAYS = 14;

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function findDuplicate({ category, latitude, longitude }) {
  const [candidates] = await pool.query(
    `SELECT id, latitude, longitude, support_count FROM complaints
     WHERE category = ? AND status IN ('pending','under_review','team_assigned')
       AND created_at >= (NOW() - INTERVAL ? DAY)`,
    [category, DUPLICATE_WINDOW_DAYS]
  );

  for (const c of candidates) {
    const dist = haversineMeters(latitude, longitude, c.latitude, c.longitude);
    if (dist <= DUPLICATE_RADIUS_METERS) {
      return c; // { id, ... }
    }
  }
  return null;
}

module.exports = { findDuplicate };
