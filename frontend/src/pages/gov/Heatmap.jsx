import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import RiskBadge from '../../components/RiskBadge';

/**
 * Lightweight heatmap view. Ships as a styled list + simple SVG plot so the
 * app works without a Google Maps API key. To use real Google Maps:
 *   1. Add <script src="https://maps.googleapis.com/maps/api/js?key=YOUR_KEY"></script>
 *      to index.html
 *   2. Replace the <svg> block below with a <div ref={mapRef}> and initialize
 *      `new google.maps.Map(...)`, plotting `complaints` and `predictions` as
 *      markers/heatmap layer (google.maps.visualization.HeatmapLayer).
 */
const RISK_COLOR = { low: '#3F9142', medium: '#D6A93B', high: '#D6672B', critical: '#B33A3A' };

export default function Heatmap() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/dashboard/heatmap').then(({ data }) => setData(data.data));
  }, []);

  if (!data) return <p className="p-10 text-ink/50">Loading heatmap…</p>;

  const { complaints, predictions } = data;
  const lats = complaints.map((c) => c.latitude).concat(predictions.map((p) => p.center_lat));
  const lngs = complaints.map((c) => c.longitude).concat(predictions.map((p) => p.center_lng));
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const pad = 0.01;

  function project(lat, lng) {
    const x = ((lng - (minLng - pad)) / ((maxLng + pad) - (minLng - pad))) * 640;
    const y = 400 - ((lat - (minLat - pad)) / ((maxLat + pad) - (minLat - pad))) * 400;
    return [x, y];
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <h1 className="font-display text-2xl font-semibold text-ink">Smart Heatmap</h1>
      <p className="text-ink/60 text-sm mt-1">Live complaints and next-day risk zones. Plug in Google Maps API for production geo-rendering.</p>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 bg-white border border-teal/10 rounded-xl2 p-4">
          <svg viewBox="0 0 640 400" className="w-full h-auto bg-teal-light rounded-lg">
            {predictions.map((p, i) => {
              const [x, y] = project(p.center_lat, p.center_lng);
              return <circle key={`p${i}`} cx={x} cy={y} r={26} fill={RISK_COLOR[p.risk_level]} opacity={0.25} />;
            })}
            {complaints.map((c) => {
              const [x, y] = project(c.latitude, c.longitude);
              return <circle key={c.id} cx={x} cy={y} r={6} fill={RISK_COLOR[c.severity] || '#0F6B5C'} stroke="white" strokeWidth={1.5} />;
            })}
          </svg>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-teal/10 rounded-xl2 p-4">
            <h2 className="font-medium text-ink mb-2">Predicted risk zones</h2>
            {predictions.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-1.5 border-b border-ink/5 last:border-0">
                <span>{p.ward_name} · <span className="text-ink/50 capitalize">{p.category.replace('_', ' ')}</span></span>
                <RiskBadge level={p.risk_level} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
