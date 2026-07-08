import React from 'react';
import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-20 text-center">
      <p className="text-clay font-medium text-sm tracking-widest uppercase">AI Clean City Co‑Pilot</p>
      <h1 className="font-display text-5xl font-semibold text-ink mt-3 leading-tight">
        Predict. Prevent.<br />Keep Cities Clean.
      </h1>
      <p className="text-ink/60 max-w-xl mx-auto mt-5">
        A civic AI assistant that spots garbage overflow, pollution, and road damage before they
        become complaints — not after.
      </p>
      <div className="flex items-center justify-center gap-3 mt-8">
        <Link to="/register" className="bg-teal hover:bg-teal-dark text-white rounded-lg px-6 py-3 font-medium transition-colors">
          Report an issue
        </Link>
        <Link to="/login" className="border border-ink/20 hover:border-ink/40 text-ink rounded-lg px-6 py-3 font-medium transition-colors">
          Government login
        </Link>
      </div>
    </div>
  );
}
