import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'citizen' ? '/citizen' : '/gov/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-white rounded-xl2 border border-teal/10 shadow-sm p-8">
        <h1 className="font-display text-2xl font-semibold text-ink mb-1">Welcome back</h1>
        <p className="text-ink/60 text-sm mb-6">Log in to report or manage civic issues.</p>

        {error && <p className="mb-4 text-sm text-risk-critical bg-risk-critical/10 border border-risk-critical/20 rounded-lg px-3 py-2">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-ink/70">Email</label>
            <input type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal" />
          </div>
          <div>
            <label className="text-sm text-ink/70">Password</label>
            <input type="password" required value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal" />
          </div>
          <button disabled={busy} type="submit"
            className="w-full bg-teal hover:bg-teal-dark text-white rounded-lg py-2.5 font-medium transition-colors disabled:opacity-60">
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="text-sm text-ink/60 mt-6">
          New here? <Link to="/register" className="text-teal font-medium">Create an account</Link>
        </p>
        <div className="mt-6 text-xs text-ink/40 border-t border-ink/10 pt-4">
          Demo accounts (after running the seed script): citizen@demo.com · officer@demo.com · admin@demo.com
        </div>
      </div>
    </div>
  );
}
