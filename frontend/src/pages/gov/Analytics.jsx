import React, { useEffect, useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend
} from 'chart.js';
import api from '../../services/api';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend);

export default function Analytics() {
  const [daily, setDaily] = useState([]);
  const [wardPerf, setWardPerf] = useState([]);

  useEffect(() => {
    api.get('/analytics/daily-complaints').then(({ data }) => setDaily(data.data));
    api.get('/analytics/ward-performance').then(({ data }) => setWardPerf(data.data));
  }, []);

  const dailyChart = {
    labels: daily.map((d) => new Date(d.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'Complaints per day',
      data: daily.map((d) => d.count),
      borderColor: '#0F6B5C',
      backgroundColor: '#0F6B5C33',
      tension: 0.3,
      fill: true
    }]
  };

  const wardChart = {
    labels: wardPerf.map((w) => w.ward_name),
    datasets: [{
      label: 'Resolution rate (%)',
      data: wardPerf.map((w) => w.resolution_rate || 0),
      backgroundColor: '#C6672B'
    }]
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="font-display text-2xl font-semibold text-ink">Analytics</h1>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-white border border-teal/10 rounded-xl2 p-5">
          <h2 className="font-medium text-ink mb-3">Daily complaints (30 days)</h2>
          <Line data={dailyChart} />
        </div>
        <div className="bg-white border border-teal/10 rounded-xl2 p-5">
          <h2 className="font-medium text-ink mb-3">Ward resolution rate</h2>
          <Bar data={wardChart} />
        </div>
      </div>
    </div>
  );
}
