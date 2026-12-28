'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RESOURCES, optionLabel } from '@/lib/resources.js';
import { api } from '@/lib/client.js';
import { cn, fmtDate, thumbOf } from '@/lib/utils.js';
import { Badge } from '@/components/ui.jsx';
import { RecordForm } from './RecordForm.jsx';
import { useToast } from '@/components/Toast.jsx';

import { TenderResult } from './TenderResult.jsx';
import { VACANCY_STATES } from '@/lib/careers.js';
import { TENDER_STATES } from '@/lib/tenders.js';
function Cell({ col, row }) {
  const v = row[col.key];
  if (col.type === 'image') {
    // eslint-disable-next-line @next/next/no-img-element
    return v ? <img src={thumbOf(v)} alt="" className="h-10 w-14 rounded object-cover" /> : <span className="flex h-10 w-14 items-center justify-center rounded bg-slate-100 text-xs text-slate-400">—</span>;
  }
  if (col.type === 'bool') return v ? <span className="text-emerald-600" aria-label="Yes">✓</span> : <span className="text-slate-300" aria-label="No">–</span>;
  if (col.type === 'date') return <>{fmtDate(v)}</>;
  if (col.type === 'tenderResult') return row.outcome === 'awarded' ? [row.awardee, row.awardAmount].filter(Boolean).join(' · ') || 'Awarded' : row.outcome === 'cancelled' ? 'Cancelled' : row.state === 'closed' ? <span className="text-amber-700">Pending</span> : '—';
  if (col.type === 'vacancy') { const s = VACANCY_STATES[v] || VACANCY_STATES.open; return <Badge tone={s.tone}>{s.label}</Badge>; }
  if (col.type === 'apps') return <a className="link font-semibold" href={`/admin/inbox/job_applications?vacancy=${row.id}`}>{row.apps || 0}{row.newApps ? ` (${row.newApps} new)` : ''}</a>;
  if (col.type === 'tender') { const s = TENDER_STATES[v] || TENDER_STATES.open; return <Badge tone={s.tone}>{s.label}</Badge>; }
  if (col.type === 'status') return <Badge tone={v === 'expired' ? 'slate' : 'green'}>{v === 'expired' ? 'Expired' : 'Active'}</Badge>;
  return <span className="line-clamp-2">{String(v ?? '')}</span>;
}

// Full list + add/edit/delete/reorder screen for a resource. Used in /admin and inside the front-end editor.
export function ResourceManager({ resource, onChange, startWith }) {
  const cfg = RESOURCES[resource];
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1, extra: {} });
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(startWith ?? null); // null = list; { id } = form
  const dragId = useRef(null);

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try {
      const sp = new URLSearchParams({ page: String(page), size: cfg.orderable ? '100' : '15' });
      if (q) sp.set('q', q);
      for (const [k, v] of Object.entries(filters)) if (v) sp.set(k, v);
      const r = await api(`/api/admin/r/${resource}?${sp}`);
      setRows(r.items); setMeta(r);
      if (cfg.single && !startWith) setEditing((cur) => cur || { id: r.items[0]?.id || null });
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  }, [resource, page, q, filters, cfg, startWith]);

  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const canReorder = cfg.orderable && !q && !Object.values(filters).some(Boolean);
  const persistOrder = async (list) => {
    setRows(list);
    try {
      const r = await api(`/api/admin/r/${resource}/reorder`, { method: 'POST', body: { ids: list.map((x) => x.id) } });
      toast(r.pending ? 'New order submitted for approval.' : 'Order saved.', r.pending ? 'info' : 'success');
      if (r.pending) load(); else onChange?.();
    } catch (e) { toast(e.message, 'error'); load(); }
  };
  const move = (i, d) => { const a = [...rows]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; persistOrder(a); };
  const drop = (overId) => {
    const from = rows.findIndex((r) => r.id === dragId.current);
    const to = rows.findIndex((r) => r.id === overId);
    dragId.current = null;
    if (from < 0 || to < 0 || from === to) return;
    const a = [...rows]; const [m] = a.splice(from, 1); a.splice(to, 0, m); persistOrder(a);
  };
  const remove = async (row) => {
    if (!window.confirm(`Delete “${row[cfg.titleField] || cfg.label}”?`)) return;
    try {
      const r = await api(`/api/admin/r/${resource}/${row.id}`, { method: 'DELETE' });
      toast(r.pending ? 'Deletion submitted for approval.' : 'Deleted.', r.pending ? 'info' : 'success');
      load(); onChange?.();
    } catch (e) { toast(e.message, 'error'); }
  };

  if (editing?.result) {
    return (
      <div>
        <button className="btn btn-ghost btn-sm mb-4" onClick={() => setEditing(null)}>← Back to tenders</button>
        <h2 className="mb-4 font-display text-2xl font-bold text-navy-900">Record tender result</h2>
        <TenderResult id={editing.id} onCancel={() => setEditing(null)} onDone={(r) => { setEditing(null); load(); onChange?.(r); }} />
      </div>
    );
  }

  if (editing) {
    return (
      <div>
        {!cfg.single && <button className="btn btn-ghost btn-sm mb-4" onClick={() => setEditing(null)}>← Back to {cfg.plural.toLowerCase()}</button>}
        <h2 className="mb-4 font-display text-2xl font-bold text-navy-900">{editing.id ? `Edit ${cfg.label.toLowerCase()}` : `Add ${cfg.label.toLowerCase()}`}</h2>
        <RecordForm resource={resource} id={editing.id} onCancel={cfg.single ? undefined : () => setEditing(null)} onDone={(r) => { if (cfg.single) setEditing({ id: r.doc?.id || editing.id }); else setEditing(null); load(); onChange?.(r); }} />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {cfg.search && <input type="search" className="input max-w-xs" placeholder={`Search ${cfg.plural.toLowerCase()}…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />}
        {(cfg.filters || []).map((f) => (
          <select key={f.name} className="input w-auto max-w-[14rem]" value={filters[f.name] || ''} onChange={(e) => { setFilters({ ...filters, [f.name]: e.target.value }); setPage(1); }} aria-label={`Filter by ${f.name}`}>
            <option value="">All {f.name.replace(/([A-Z])/g, ' $1').toLowerCase()}s</option>
            {(f.options || (meta.extra?.[f.name] || []).map((x) => [x, x])).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
        <button className="btn btn-primary ml-auto" onClick={() => setEditing({ id: null })}>+ Add {cfg.label.toLowerCase()}</button>
      </div>
      {canReorder && rows.length > 1 && <p className="mb-2 text-xs text-slate-500">Drag rows or use the arrows to change the order shown on the website.</p>}
      {err && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {canReorder && <th className="w-16 px-3 py-2" />}
              {cfg.columns.map((c) => <th key={c.key} className="px-3 py-2 font-semibold">{c.label || (c.type === 'image' ? '' : c.key.replace(/([A-Z])/g, ' $1'))}</th>)}
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !rows.length && <tr><td colSpan={9} className="px-3 py-10 text-center text-slate-500">Loading…</td></tr>}
            {!loading && !rows.length && <tr><td colSpan={9} className="px-3 py-10 text-center text-slate-500">Nothing here yet. Use “Add” to create the first one.</td></tr>}
            {rows.map((r, i) => (
              <tr key={r.id} className={cn('hover:bg-slate-50', r.published === false && 'opacity-60')} draggable={canReorder} onDragStart={() => { dragId.current = r.id; }} onDragOver={(e) => canReorder && e.preventDefault()} onDrop={() => canReorder && drop(r.id)}>
                {canReorder && (
                  <td className="px-3 py-2 text-slate-400">
                    <span className="cursor-grab select-none" aria-hidden>⋮⋮</span>
                    <button className="ml-1 px-1 hover:text-navy-700 disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                    <button className="px-1 hover:text-navy-700 disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Move down">↓</button>
                  </td>
                )}
                {cfg.columns.map((c, k) => (
                  <td key={c.key} className={cn('px-3 py-2', k === 0 || c.key === cfg.titleField ? 'font-medium text-slate-900' : 'text-slate-600')}>
                    {c.key === 'docStatus' ? optionLabel([['available', 'Available'], ['updating', 'Being updated'], ['not_applicable', 'Not applicable']], r[c.key]) : c.key === 'type' && resource === 'calendar' ? optionLabel(RESOURCES.calendar.fields[1].options, r.type) : <Cell col={c} row={r} />}
                    {c.key === cfg.titleField && r.published === false && <Badge className="ml-2" tone="slate">Hidden</Badge>}
                  </td>
                ))}
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {resource === 'albums' && <a className="btn btn-gold btn-sm mr-1" href={`/admin/gallery/${r.id}`}>Photos</a>}
                  {resource === 'tenders' && r.state !== 'upcoming' && <button className="btn btn-gold btn-sm mr-1" onClick={() => setEditing({ id: r.id, result: true })}>{r.outcome ? 'Edit result' : 'Record result'}</button>}
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing({ id: r.id })}>Edit</button>
                  {!cfg.single && <button className="btn btn-ghost btn-sm ml-1 text-red-600" onClick={() => remove(r)}>Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {meta.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>{meta.total} total</span>
          <div className="flex items-center gap-2">
            <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <span>Page {page} of {meta.pages}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}
