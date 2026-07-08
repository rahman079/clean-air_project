import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function CitizenHome() {
  const { user } = useAuth();
  return (
    <div className="max-w-5xl mx-auto px-6 py-14">
      <p className="text-clay font-medium text-sm tracking-wide uppercase">Citizen Portal</p>
      <h1 className="font-display text-4xl font-semibold text-ink mt-2">
        Hi {user?.name?.split(' ')[0]}, spot something that needs fixing?
      </h1>
      <p className="text-ink/60 mt-3 max-w-xl">
        Upload a photo — our AI identifies the issue, checks it isn't already reported, and routes it
        to the right ward team automatically.
      </p>

      <div className="mt-8 grid sm:grid-cols-2 gap-4">
        <Link to="/citizen/report" className="block bg-teal text-white rounded-xl2 p-6 hover:bg-teal-dark transition-colors">
          <p className="font-display text-xl font-semibold">Report an issue →</p>
          <p className="text-white/80 text-sm mt-1">Garbage, smoke, potholes, waterlogging, illegal dumping.</p>
        </Link>
        <Link to="/citizen/history" className="block bg-white border border-teal/15 rounded-xl2 p-6 hover:border-teal/40 transition-colors">
          <p className="font-display text-xl font-semibold text-ink">My complaints →</p>
          <p className="text-ink/60 text-sm mt-1">Track status from submission to resolution.</p>
        </Link>
      </div>
    </div>
  );
}
