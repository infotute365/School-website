'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client.js';
import { cn } from '@/lib/utils.js';
import { CALENDAR_TYPES } from '@/lib/resources.js';
import { ResourceManager } from '@/components/editor/ResourceManager.jsx';
import { RecordForm } from '@/components/editor/RecordForm.jsx';
import { useToast, useMe } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';
import { Card } from './bits.jsx';

const CHIP = { holiday: 'bg-red-100 text-red-800', exam: 'bg-blue-100 text-blue-800', ptm: 'bg-amber-100 text-amber-800', activity: 'bg-emerald-100 text-emerald-800', other: 'bg-slate-200 text-slate-700', event: 'bg-violet-100 text-violet-800' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');
const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const d10 = (v) => String(v || '').slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const diff = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
const nice = (s) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const h = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-slate-900/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className={cn('mt-10 w-full rounded-2xl bg-white p-5 shadow-2xl', wide ? 'max-w-2xl' : 'max-w-md')}>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg font-bold text-navy-900">{title}</h2><button className="text-slate-500" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

function QuickAdd({ date, onDone, onClose }) {
  const toast = useToast();
  const me = useMe();
  const [f, setF] = useState({ title: '', type: 'activity', endDate: '', description: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await api('/api/admin/r/calendar', { method: 'POST', body: { ...f, startDate: date, endDate: f.endDate && f.endDate > date ? f.endDate : '', published: true } });
      toast(r.pending ? 'Submitted for administrator approval.' : 'Entry added.', r.pending ? 'info' : 'success');
      onDone();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Add entry · ${nice(date)}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
        <div><label className="label" htmlFor="qa-title">Title</label><input id="qa-title" className="input" autoFocus required maxLength={200} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="qa-type">Type</label><select id="qa-type" className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{CALENDAR_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label className="label" htmlFor="qa-end">Until (optional)</label><input id="qa-end" type="date" className="input" min={date} value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></div>
        </div>
        <div><label className="label" htmlFor="qa-desc">Details (optional)</label><textarea id="qa-desc" className="input" rows={2} maxLength={600} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <div className="flex gap-2"><button className="btn btn-primary" disabled={busy || !f.title.trim()}>{busy ? 'Saving…' : can(me, 'publish') ? 'Save' : 'Submit for approval'}</button><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}

function ImportPanel({ onDone }) {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [res, setRes] = useState(null);
  const [replace, setReplace] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async (mode) => {
    setBusy(true); setErr('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('mode', mode); if (replace) { form.append('replace', '1'); form.append('confirm', confirm); }
      const r = await api('/api/admin/calendar/import', { method: 'POST', form });
      if (mode === 'preview') setRes(r);
      else { toast(`Imported ${r.added} entries${r.removed ? `, replaced ${r.removed}` : ''}.`); setRes(null); setFile(null); onDone(); }
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <Card className="mb-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-navy-900">Import the calendar from Excel</h2>
        <a className="btn btn-outline btn-sm" href="/api/admin/calendar/import" download>⬇ Download Excel template</a>
      </div>
      <ol className="mb-3 list-decimal pl-5 text-sm text-slate-600"><li>Download the template and fill one entry per row (Date, End date, Title, Type, Description).</li><li>Choose the file and press <b>Check file</b> — nothing is saved yet.</li><li>Review the result and press <b>Import</b>.</li></ol>
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" accept=".xlsx" className="text-sm" onChange={(e) => { setFile(e.target.files?.[0] || null); setRes(null); setErr(''); }} aria-label="Excel file" />
        <button className="btn btn-primary btn-sm" disabled={!file || busy} onClick={() => send('preview')}>{busy && !res ? 'Checking…' : 'Check file'}</button>
      </div>
      {err && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
      {res && (
        <div className="mt-4">
          <p className="mb-2 text-sm"><b className="text-emerald-700">{res.counts.ok} ready</b> · <b className="text-red-700">{res.counts.error} with errors</b> · <b className="text-slate-600">{res.counts.duplicate} already present / repeated</b>{res.truncated && ' · only the first 600 rows were checked'}</p>
          <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
            <table className="min-w-full text-xs"><thead className="sticky top-0 bg-slate-50 text-left"><tr><th className="p-2">Row</th><th className="p-2">Date</th><th className="p-2">Until</th><th className="p-2">Title</th><th className="p-2">Type</th><th className="p-2">Result</th></tr></thead>
              <tbody>{res.rows.map((r) => (
                <tr key={r.row} className={cn('border-t border-slate-100', r.status === 'error' && 'bg-red-50', r.status === 'duplicate' && 'bg-slate-50 text-slate-500')}>
                  <td className="p-2">{r.row}</td><td className="p-2 whitespace-nowrap">{r.start || '—'}</td><td className="p-2 whitespace-nowrap">{r.end}</td><td className="p-2">{r.title}</td><td className="p-2">{r.type}</td>
                  <td className="p-2">{r.status === 'ok' ? <span className="text-emerald-700">✔ OK{r.message && <span className="block text-slate-500">{r.message}</span>}</span> : r.status === 'error' ? <span className="text-red-700">✘ {r.message}</span> : <span>↷ {r.message}</span>}</td>
                </tr>))}</tbody></table>
          </div>
          <div className="mt-3 space-y-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={replace} onChange={(e) => { setReplace(e.target.checked); setRes(null); }} /> Replace this session’s existing entries instead of adding to them</label>
            {replace && <div><label className="label" htmlFor="rep">Type REPLACE to confirm (existing entries of the session are deleted first)</label><input id="rep" className="input max-w-xs" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>}
            <button className="btn btn-primary" disabled={busy || !res.counts.ok || (replace && confirm !== 'REPLACE')} onClick={() => send('import')}>{busy ? 'Importing…' : `Import ${res.counts.ok} entries`}</button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function CalendarAdmin() {
  const toast = useToast();
  const me = useMe();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [view, setView] = useState('month');
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [adding, setAdding] = useState(null);
  const [editing, setEditing] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [drag, setDrag] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const [c, e] = await Promise.all([api('/api/admin/r/calendar?all=1'), api('/api/admin/r/events?all=1').catch(() => ({ items: [] }))]);
      setItems(c.items); setEvents(e.items); setErr('');
    } catch (x) { setErr(x.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const byDay = useMemo(() => {
    const map = {};
    const put = (k, v) => { (map[k] ||= []).push(v); };
    for (const it of items) {
      const s = d10(it.startDate), e = d10(it.endDate) || s;
      for (let i = 0, n = Math.min(diff(s, e), 120); i <= n; i++) put(addDays(s, i), { kind: 'calendar', it, first: i === 0 });
    }
    for (const ev of events) {
      const s = d10(ev.date), e = d10(ev.endDate) || s;
      for (let i = 0, n = Math.min(diff(s, e), 60); i <= n; i++) put(addDays(s, i), { kind: 'event', it: ev, first: i === 0 });
    }
    return map;
  }, [items, events]);

  const { y, m } = ym;
  const first = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const go = (n) => setYm(({ y: yy, m: mm }) => { const d = new Date(yy, mm + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const todayKey = key(now.getFullYear(), now.getMonth(), now.getDate());

  const drop = async (day) => {
    const it = drag; setDrag(null);
    if (!it) return;
    const s = d10(it.startDate); if (s === day) return;
    const span = it.endDate ? diff(s, d10(it.endDate)) : 0;
    try {
      const r = await api(`/api/admin/r/calendar/${it.id}`, { method: 'PUT', body: { title: it.title, type: it.type, description: it.description || '', published: it.published !== false, startDate: day, endDate: span > 0 ? addDays(day, span) : '' } });
      toast(r.pending ? 'Move submitted for approval.' : `Moved to ${nice(day)}.`, r.pending ? 'info' : 'success'); load();
    } catch (x) { toast(x.message, 'error'); }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-sm">
          {[['month', 'Month'], ['list', 'List']].map(([v, l]) => <button key={v} className={cn('rounded-md px-3 py-1.5', view === v ? 'bg-navy-800 text-white' : 'text-slate-600')} onClick={() => setView(v)}>{l}</button>)}
        </div>
        {can(me, 'calendar') && <button className="btn btn-outline btn-sm ml-auto" onClick={() => setShowImport(!showImport)}>⬆ Import from Excel</button>}
        <button className="btn btn-primary btn-sm" onClick={() => setAdding(todayKey)}>+ Add entry</button>
      </div>
      {showImport && <ImportPanel onDone={() => { load(); setShowImport(false); }} />}
      {err && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
      {view === 'list' ? <ResourceManager resource="calendar" onChange={load} /> : (
        <Card>
          <div className="mb-3 flex items-center gap-2">
            <button className="btn btn-outline btn-sm" onClick={() => go(-1)} aria-label="Previous month">‹</button>
            <h2 className="min-w-[10rem] text-center font-display text-xl font-bold text-navy-900">{MONTHS[m]} {y}</h2>
            <button className="btn btn-outline btn-sm" onClick={() => go(1)} aria-label="Next month">›</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>Today</button>
            <span className="ml-auto hidden text-xs text-slate-500 sm:block">Click a date to add · click an entry to edit · drag an entry to move it</span>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="py-1">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (!d) return <div key={i} className="min-h-[5.5rem] rounded-lg bg-slate-50/60" />;
              const k = key(y, m, d);
              const list = byDay[k] || [];
              return (
                <div key={i} className={cn('group relative min-h-[5.5rem] cursor-pointer rounded-lg border bg-white p-1 text-left transition hover:border-emerald-400 hover:bg-emerald-50/40', k === todayKey ? 'border-navy-500 ring-1 ring-navy-300' : 'border-slate-200')}
                  onClick={() => setAdding(k)} onDragOver={(e) => drag && e.preventDefault()} onDrop={() => drop(k)} role="button" tabIndex={0} aria-label={`Add an entry on ${nice(k)}`}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && (e.preventDefault(), setAdding(k))}>
                  <span className={cn('text-xs font-bold', k === todayKey ? 'text-navy-700' : 'text-slate-700')}>{d}</span>
                  <span className="absolute right-1.5 top-0.5 hidden font-bold text-emerald-600 group-hover:block" aria-hidden>＋</span>
                  {list.slice(0, 3).map((x, j) => (
                    <button key={j} type="button" draggable={x.kind === 'calendar'} onDragStart={() => x.kind === 'calendar' && setDrag(x.it)} onDragEnd={() => setDrag(null)}
                      onClick={(e) => { e.stopPropagation(); if (x.kind === 'calendar') setEditing(x.it.id); }} title={x.it.title + (x.kind === 'event' ? ' (event – edit under Events)' : '')}
                      className={cn('mt-0.5 block w-full truncate rounded px-1 py-0.5 text-left text-[10px] leading-tight', CHIP[x.kind === 'event' ? 'event' : x.it.type] || CHIP.other, !x.first && 'opacity-70')}>
                      {x.first ? '' : '↳ '}{x.it.title}
                    </button>
                  ))}
                  {list.length > 3 && <span className="mt-0.5 block text-[10px] text-slate-500">+{list.length - 3} more</span>}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">{CALENDAR_TYPES.map(([k, l]) => <span key={k} className={cn('rounded px-2 py-0.5', CHIP[k])}>{l}</span>)}<span className={cn('rounded px-2 py-0.5', CHIP.event)}>Event (from Events)</span></div>
        </Card>
      )}
      {adding && <QuickAdd date={adding} onClose={() => setAdding(null)} onDone={() => { setAdding(null); load(); }} />}
      {editing && <Modal title="Edit calendar entry" wide onClose={() => setEditing(null)}><RecordForm resource="calendar" id={editing} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} /></Modal>}
    </div>
  );
}
