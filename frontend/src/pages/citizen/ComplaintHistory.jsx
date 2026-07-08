import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import RiskBadge from '../../components/RiskBadge';

const STATUS_LABEL = {
  pending: 'Pending', under_review: 'Under review', team_assigned: 'Team assigned',
  resolved: 'Resolved', rejected: 'Rejected'
};

export default function ComplaintHistory() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/complaints/mine').then(({ data }) => setComplaints(data.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="font-display text-2xl font-semibold text-ink">My complaints</h1>

      {loading && <p className="text-ink/50 mt-6">Loading…</p>}
      {!loading && complaints.length === 0 && (
        <p className="text-ink/50 mt-6">You haven't reported any issues yet.</p>
      )}

      <div className="mt-6 space-y-4">
        {complaints.map((c) => (
          <div key={c.id} className="bg-white border border-teal/10 rounded-xl2 p-5 flex gap-4">
            {c.image_url && <img src={c.image_url} alt={c.category} className="w-24 h-24 object-cover rounded-lg flex-shrink-0" />}
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="font-medium text-ink capitalize">{c.category.replace('_', ' ')}</p>
                <RiskBadge level={c.ai_severity} />
              </div>
              <p className="text-sm text-ink/60 mt-1">{c.description || c.address_text || 'No description'}</p>
              <div className="flex items-center gap-3 mt-2 text-xs text-ink/50">
                <span>Status: <strong className="text-ink/80">{STATUS_LABEL[c.status]}</strong></span>
                <span>·</span>
                <span>{new Date(c.created_at).toLocaleDateString()}</span>
                {c.support_count > 0 && <><span>·</span><span>{c.support_count} others reported this too</span></>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
