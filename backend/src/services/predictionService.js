/**
 * Prediction Engine
 * Heuristic risk-scoring model (hackathon-appropriate, explainable, fast).
 * Inputs: recent complaint volume per ward/category, weather, festival calendar,
 * population density.
 * Swap `scoreWard()` internals for a trained ML model later without touching callers.
 */
const { pool } = require('../config/db');
const fetch = require('node-fetch');

const CATEGORY_MAP = {
  garbage_overflow: ['garbage', 'illegal_dumping'],
  illegal_dumping: ['illegal_dumping'],
  high_pollution: ['smoke'],
  road_damage: ['broken_road']
};

async function getWeather(lat, lng) {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) return { condition: 'unknown', rainMm: 0 };
  try {
    const resp = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${key}&units=metric`
    );
    const data = await resp.json();
    return {
      condition: data?.weather?.[0]?.main?.toLowerCase() || 'unknown',
      rainMm: data?.rain?.['1h'] || 0
    };
  } catch (e) {
    return { condition: 'unknown', rainMm: 0 };
  }
}

// Simple static festival calendar for the demo — replace with a real calendar API/table.
const UPCOMING_FESTIVALS = ['2026-08-15', '2026-08-28', '2026-10-20'];
function isFestivalNear(daysAhead = 3) {
  const today = new Date();
  return UPCOMING_FESTIVALS.some((f) => {
    const diff = (new Date(f) - today) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= daysAhead;
  });
}

function riskLevelFromScore(score) {
  if (score >= 85) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

async function scoreWard(ward, predictionCategory) {
  const complaintCategories = CATEGORY_MAP[predictionCategory];
  const placeholders = complaintCategories.map(() => '?').join(',');

  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt FROM complaints
     WHERE ward_id = ? AND category IN (${placeholders})
       AND created_at >= (NOW() - INTERVAL 14 DAY)`,
    [ward.id, ...complaintCategories]
  );
  const recentComplaints = rows[0].cnt;

  const weather = await getWeather(ward.center_lat, ward.center_lng);
  const festivalNearby = isFestivalNear();
  const densityFactor = ward.population ? Math.min(ward.population / 50000, 1.5) : 1;

  // Weighted heuristic score, 0-100
  let score = 0;
  score += Math.min(recentComplaints * 6, 55);           // complaint trend, capped
  score += festivalNearby ? 15 : 0;                       // festivals spike waste
  score += weather.condition === 'rain' ? 12 : 0;         // rain -> waterlogging/road risk
  score += densityFactor * 10;                            // dense wards -> higher baseline risk
  score = Math.min(Math.round(score), 99);

  return {
    wardId: ward.id,
    wardName: ward.name,
    category: predictionCategory,
    probability: score,
    riskLevel: riskLevelFromScore(score),
    factors: { recentComplaints, festivalNearby, weather: weather.condition, densityFactor }
  };
}

async function generatePredictions() {
  const [wards] = await pool.query('SELECT * FROM wards');
  const categories = Object.keys(CATEGORY_MAP);
  const results = [];

  for (const ward of wards) {
    for (const category of categories) {
      const prediction = await scoreWard(ward, category);
      results.push(prediction);

      await pool.query(
        `INSERT INTO predictions (ward_id, category, probability, risk_level, factors_json, predicted_for_date)
         VALUES (?, ?, ?, ?, ?, CURDATE() + INTERVAL 1 DAY)`,
        [ward.id, category, prediction.probability, prediction.riskLevel, JSON.stringify(prediction.factors)]
      );
    }
  }
  return results;
}

module.exports = { generatePredictions, scoreWard, riskLevelFromScore };
