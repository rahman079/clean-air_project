import React from 'react';

const STYLES = {
  low:      'bg-risk-low/10 text-risk-low border-risk-low/30',
  medium:   'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  high:     'bg-risk-high/10 text-risk-high border-risk-high/30',
  critical: 'bg-risk-critical/10 text-risk-critical border-risk-critical/30'
};

export default function RiskBadge({ level }) {
  const l = (level || 'low').toLowerCase();
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${STYLES[l] || STYLES.low}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {l.charAt(0).toUpperCase() + l.slice(1)}
    </span>
  );
}
