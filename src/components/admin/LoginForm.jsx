'use client';
import { useState } from 'react';
import { api } from '@/lib/client.js';

export default function LoginForm({ school }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: { email, password } });
      window.location.href = r.user.mustChangePassword ? '/admin/account?force=1' : '/admin';
    } catch (err) { setMsg(err.message); setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_20%_10%,rgb(var(--c-gold-500)/.25),transparent_45%),linear-gradient(135deg,rgb(var(--c-navy-900)),rgb(var(--c-navy-700)))] p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl" noValidate>
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-gold-600">Admin panel</p>
        <h1 className="mt-1 text-center font-display text-3xl font-bold text-navy-900">{school}</h1>
        <p className="mb-6 mt-1 text-center text-sm text-slate-500">Sign in to manage the website</p>
        {msg && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{msg}</p>}
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" autoComplete="username" className="input mb-4" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <label htmlFor="password" className="label">Password</label>
        <input id="password" type="password" autoComplete="current-password" className="input mb-6" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="mt-5 text-center text-xs text-slate-500"><a href="/" className="link">← Back to website</a></p>
      </form>
    </div>
  );
}
