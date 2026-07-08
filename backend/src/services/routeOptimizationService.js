/**
 * Route Optimization Service
 * Nearest-neighbour heuristic with a priority weighting (critical complaints
 * pulled to the front of the route even if slightly further away).
 * Good enough for a hackathon demo; swap for Google OR-Tools / Directions API
 * "optimize:true" waypoints for production-grade routing.
 */
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

const SEVERITY_WEIGHT = { critical: 0, high: 1, medium: 2, low: 3 }; // lower = higher priority

/**
 * @param {{lat:number,lng:number}} start - truck's current location
 * @param {Array<{id:number, lat:number, lng:number, severity:string}>} stops
 * @returns {Array} ordered stops with cumulative distance
 */
function optimizeRoute(start, stops) {
  const remaining = [...stops];
  const route = [];
  let current = start;
  let totalKm = 0;

  while (remaining.length) {
    // score = distance + priority penalty (critical stops effectively "closer")
    let bestIdx = 0;
    let bestScore = Infinity;
    remaining.forEach((stop, idx) => {
      const dist = haversineKm(current.lat, current.lng, stop.lat, stop.lng);
      const priorityPenalty = SEVERITY_WEIGHT[stop.severity] ?? 2;
      const score = dist + priorityPenalty * 0.4; // priority nudges order, distance still dominant
      if (score < bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });
    const next = remaining.splice(bestIdx, 1)[0];
    const legKm = haversineKm(current.lat, current.lng, next.lat, next.lng);
    totalKm += legKm;
    route.push({ ...next, legKm: Number(legKm.toFixed(2)), cumulativeKm: Number(totalKm.toFixed(2)) });
    current = next;
  }

  // Rough fuel estimate: 3.5 km per litre for a garbage truck
  const estimatedFuelLitres = Number((totalKm / 3.5).toFixed(2));

  return { orderedStops: route, totalKm: Number(totalKm.toFixed(2)), estimatedFuelLitres };
}

/**
 * Splits complaints across N trucks (round-robin by nearest truck), then
 * optimizes each truck's route independently.
 */
function assignAndOptimize(trucks, complaints) {
  const assignments = trucks.map((t) => ({ truck: t, stops: [] }));

  complaints.forEach((c) => {
    let bestTruckIdx = 0;
    let bestDist = Infinity;
    trucks.forEach((t, idx) => {
      const d = haversineKm(t.lat, t.lng, c.lat, c.lng);
      if (d < bestDist) {
        bestDist = d;
        bestTruckIdx = idx;
      }
    });
    assignments[bestTruckIdx].stops.push(c);
  });

  return assignments.map((a) => ({
    truckId: a.truck.id,
    truckName: a.truck.name,
    ...optimizeRoute({ lat: a.truck.lat, lng: a.truck.lng }, a.stops)
  }));
}

module.exports = { optimizeRoute, assignAndOptimize, haversineKm };
