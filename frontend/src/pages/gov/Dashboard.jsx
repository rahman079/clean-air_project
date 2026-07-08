import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import RiskBadge from '../../components/RiskBadge';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [busyPredict, setBusyPredict] = useState(false);

  function load() {
    api.get('/dashboard/summary').then(({ data }) => setSummary(data.data));
  }
  useEffect(load, []);

  async function runPredictions() {
    setBusyPredict(true);
    try {
      await api.post('/predictions/run');
      load();
    } finally {
      setBusyPredict(false);
    }
  }

  if (!summary) return <p className="p-10 text-ink/50">Loading dashboard…</p>;

  const { counts, highRiskZones, recentComplaints } = summary;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-ink">Government Dashboard</h1>
        <button onClick={runPredictions} disabled={busyPredict}
          className="text-sm bg-clay hover:bg-clay/90 text-white rounded-lg px-4 py-2 disabled:opacity-60">
          {busyPredict ? 'Running model…' : 'Run prediction engine'}
        </button>
      </div>

      <div className="grid sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-6">
        <StatCard label="Total complaints" value={counts.total || 0} />
        <StatCard label="Pending" value={counts.pending || 0} accent="text-risk-medium" />
        <StatCard label="Under review" value={counts.under_review || 0} />
        <StatCard label="Team assigned" value={counts.team_assigned || 0} />
        <StatCard label="Resolved" value={counts.resolved || 0} accent="text-risk-low" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-white border border-teal/10 rounded-xl2 p-5">
          <h2 className="font-display text-lg font-semibold text-ink mb-3">High-risk zones (tomorrow)</h2>
          {highRiskZones.length === 0 && <p className="text-sm text-ink/50">No high-risk predictions yet — run the prediction engine.</p>}
          <div className="space-y-3">
            {highRiskZones.map((z, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-ink">{z.ward_name}</p>
                  <p className="text-ink/50 capitalize">{z.category.replace('_', ' ')} · {z.probability}% probability</p>
                </div>
                <RiskBadge level={z.risk_level} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-teal/10 rounded-xl2 p-5">
          <h2 className="font-display text-lg font-semibold text-ink mb-3">Recent complaints</h2>
          <div className="space-y-3">
            {recentComplaints.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-ink capitalize">{c.category.replace('_', ' ')}</p>
                  <p className="text-ink/50">{c.ward_name || 'Unassigned ward'} · {new Date(c.created_at).toLocaleDateString()}</p>
                </div>
                <RiskBadge level={c.ai_severity} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
