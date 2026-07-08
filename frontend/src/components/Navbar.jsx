import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const govLinks = [
    { to: '/gov/dashboard', label: 'Dashboard' },
    { to: '/gov/heatmap', label: 'Heatmap' },
    { to: '/gov/analytics', label: 'Analytics' },
    { to: '/gov/admin', label: 'Admin' }
  ];
  const citizenLinks = [
    { to: '/citizen', label: 'Home' },
    { to: '/citizen/report', label: 'Report Issue' },
    { to: '/citizen/history', label: 'My Complaints' }
  ];

  const links = user?.role === 'citizen' ? citizenLinks : user ? govLinks : [];

  return (
    <header className="sticky top-0 z-20 bg-ink text-sand">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="font-display text-lg font-semibold tracking-tight">
          AI Clean City <span className="text-clay">Co‑Pilot</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="text-sand/80 hover:text-sand transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden sm:inline text-sm text-sand/70">{user.name}</span>
              <button
                onClick={() => { logout(); navigate('/login'); }}
                className="text-sm bg-clay/90 hover:bg-clay px-3 py-1.5 rounded-lg transition-colors"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-sand/80 hover:text-sand">Log in</Link>
              <Link to="/register" className="text-sm bg-teal hover:bg-teal-dark px-3 py-1.5 rounded-lg transition-colors">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
