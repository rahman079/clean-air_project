import React from 'react';

export default function StatCard({ label, value, accent }) {
  return (
    <div className="bg-white rounded-xl2 border border-teal/10 p-5 shadow-sm">
      <p className="text-sm text-ink/60">{label}</p>
      <p className={`text-3xl font-display font-semibold mt-1 ${accent || 'text-ink'}`}>{value}</p>
    </div>
  );
}
