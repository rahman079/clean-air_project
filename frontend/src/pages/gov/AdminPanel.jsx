import React, { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);

  useEffect(() => {
    api.get('/admin/users').then(({ data }) => setUsers(data.data)).catch(() => {});
    api.get('/admin/teams').then(({ data }) => setTeams(data.data)).catch(() => {});
  }, []);

  function downloadReport() {
    const token = localStorage.getItem('ccc_token');
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    fetch(`${base}/admin/reports/complaints.csv`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'complaints_report.csv'; a.click();
        URL.revokeObjectURL(url);
      });
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-ink">Admin Panel</h1>
        <button onClick={downloadReport} className="text-sm bg-teal hover:bg-teal-dark text-white rounded-lg px-4 py-2">
          Download complaints report (CSV)
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-white border border-teal/10 rounded-xl2 p-5">
          <h2 className="font-medium text-ink mb-3">Users ({users.length})</h2>
          <div className="max-h-96 overflow-auto text-sm divide-y divide-ink/5">
            {users.map((u) => (
              <div key={u.id} className="py-2 flex justify-between">
                <span>{u.name} <span className="text-ink/40">· {u.email}</span></span>
                <span className="capitalize text-ink/50">{u.role}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-teal/10 rounded-xl2 p-5">
          <h2 className="font-medium text-ink mb-3">Cleaning teams ({teams.length})</h2>
          <div className="max-h-96 overflow-auto text-sm divide-y divide-ink/5">
            {teams.map((t) => (
              <div key={t.id} className="py-2 flex justify-between">
                <span>{t.name} <span className="text-ink/40">· {t.vehicle_number}</span></span>
                <span className="capitalize text-ink/50">{t.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
