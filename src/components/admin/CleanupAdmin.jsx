'use client';
import { useState } from 'react';
import { api } from '@/lib/client.js';
import { CLEAN_MODULES } from '@/lib/cleanupModules.js';
import { useMe, useToast } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';
import { Card } from './bits.jsx';

const NAMES = { notices: 'notices', news: 'news items', events: 'events', calendar: 'calendar entries', gallery: 'gallery albums', galleryPhotos: 'gallery photos', toppers: 'toppers' };

export default function CleanupAdmin() {
  const me = useMe();
  const toast = useToast();
  const [mods, setMods] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [counts, setCounts] = useState(null);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const avail = CLEAN_MODULES.filter((m) => can(me, m.key));
  const toggle = (k) => { setMods((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k])); setCounts(null); };
  const call = async (mode) => {
    setBusy(true); setErr(''); setDone(null);
    try {
      const r = await api('/api/admin/cleanup', { method: 'POST', body: { modules: mods, from, to, mode, confirm } });
      if (mode === 'preview') setCounts(r.counts);
      else { setDone(r); setCounts(null); setConfirm(''); toast('Old records deleted.'); }
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const total = counts ? Object.entries(counts).reduce((a, [, v]) => a + v, 0) : 0;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <h2 className="font-display text-xl font-bold text-navy-900">Choose what to delete</h2>
        <p className="my-3 text-sm text-slate-600">Records dated inside the range are removed for good. The public website already hides records outside the current session; use this only to free up old data.</p>
        <fieldset className="mb-4 space-y-1.5"><legend className="label">Modules</legend>
          {avail.map((m) => (
            <label key={m.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mods.includes(m.key)} onChange={() => toggle(m.key)} /> {m.label} <span className="text-xs text-slate-400">(by {m.by})</span></label>
          ))}
        </fieldset>
        <div className="mb-4 grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="cl-from">From date</label><input id="cl-from" type="date" className="input" value={from} onChange={(e) => { setFrom(e.target.value); setCounts(null); }} /></div>
          <div><label className="label" htmlFor="cl-to">To date</label><input id="cl-to" type="date" className="input" value={to} onChange={(e) => { setTo(e.target.value); setCounts(null); }} /></div>
        </div>
        <button className="btn btn-primary" disabled={busy || !mods.length || !from || !to} onClick={() => call('preview')}>{busy && !counts ? 'Counting…' : 'Preview what will be deleted'}</button>
        {err && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
      </Card>
      <Card>
        <h2 className="font-display text-xl font-bold text-navy-900">Preview &amp; confirm</h2>
        {!counts && !done && <p className="mt-3 text-sm text-slate-500">Pick modules and dates, then press Preview. Nothing is deleted at this stage.</p>}
        {counts && (
          <div className="mt-3 space-y-3 text-sm">
            <ul className="space-y-1">{Object.entries(counts).map(([k, v]) => <li key={k}><b>{v}</b> {NAMES[k] || k}</li>)}</ul>
            {total === 0 ? <p className="text-slate-500">No records fall inside this range.</p> : (
              <>
                <p className="rounded-lg bg-gold-50 px-3 py-2 text-gold-900">A full backup is saved automatically first. Uploaded image and PDF files stay on the server’s disk. This action is recorded in the activity log.</p>
                <div><label className="label" htmlFor="cl-c">Type DELETE to confirm</label><input id="cl-c" className="input max-w-xs" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
                <button className="btn btn-danger" disabled={busy || confirm !== 'DELETE'} onClick={() => call('delete')}>{busy ? 'Deleting…' : `Delete ${total} records`}</button>
              </>
            )}
          </div>
        )}
        {done && (
          <div className="mt-3 text-sm"><p className="font-semibold text-emerald-700">Done.</p>
            <ul className="mt-1 space-y-0.5">{Object.entries(done.deleted).map(([k, v]) => <li key={k}>{v} {NAMES[k] || k} deleted</li>)}</ul>
            <p className="mt-2 text-slate-500">Safety backup saved as <code>{done.safetyBackup}</code> on the server.</p></div>
        )}
      </Card>
    </div>
  );
}
