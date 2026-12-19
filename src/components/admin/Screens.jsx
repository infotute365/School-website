'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api, errorMap } from '@/lib/client.js';
import { RESOURCES, SPECIAL, resourceLabel } from '@/lib/resources.js';
import { MODULES, FLAGS, can, canAny } from '@/lib/permissions.js';
import { fmtDate, fmtDateTime, thumbOf, stripHtml, cn } from '@/lib/utils.js';
import { Badge } from '@/components/ui.jsx';
import { useMe, useToast } from '@/components/Toast.jsx';
import { useFetch, PageTitle, Card, ErrorBox } from './bits.jsx';

// ------------------------------------------------------------------ dashboard
const STAT_DEFS = [
  ['enquiries', 'Admission enquiries', '/admin/inbox/enquiries', 'enquiries'], ['contactTotal', 'Contact messages', '/admin/inbox/contact_enquiries', 'contact_enquiries'],
  ['newEnquiries', 'New enquiries', null, ['enquiries', 'contact_enquiries']],
  ['notices', 'Published notices', '/admin/r/notices', 'notices'], ['events', 'Upcoming events', '/admin/r/events', 'events'],
  ['teachers', 'Teachers', '/admin/r/teachers', 'teachers'], ['staff', 'Staff', '/admin/r/staff', 'staff'],
  ['albums', 'Gallery albums', '/admin/r/albums', 'gallery'], ['calendar', 'Upcoming calendar entries', '/admin/r/calendar', 'calendar'],
  ['pending', 'Waiting for approval', '/admin/approvals', null], ['drafts', 'Pages with unpublished drafts', '/admin/pages', 'pages'],
];

export function Dashboard() {
  const me = useMe();
  const { data, loading, error } = useFetch('/api/admin/dashboard');
  const s = data?.stats;
  return (
    <>
      <PageTitle title={`Welcome, ${me.name.split(' ')[0]}`} sub="Here’s what’s happening on the website.">
        {can(me, 'pages') && <a className="btn btn-gold" href="/?edit=1" target="_blank" rel="noopener noreferrer">✎ Edit website</a>}
        {can(me, 'notices') && <Link className="btn btn-outline" href="/admin/r/notices">Add notice</Link>}
      </PageTitle>
      <ErrorBox>{error}</ErrorBox>
      {loading && <p className="text-slate-500">Loading…</p>}
      {s && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {STAT_DEFS.filter(([, , , perm]) => !perm || canAny(me, [].concat(perm))).map(([k, label, href0]) => {
            // "New enquiries" opens whichever inbox has something new (admission first)
            const href = href0 || (s.newAdmission > 0 || !can(me, 'contact_enquiries') ? '/admin/inbox/enquiries?status=new' : '/admin/inbox/contact_enquiries?status=new');
            return (
            <Link key={k} href={href} className={cn('rounded-2xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md', (k === 'pending' || k === 'newEnquiries') && s[k] > 0 ? 'border-gold-400 bg-gold-50' : 'border-slate-200')}>
              <p className="font-display text-3xl font-bold text-navy-900">{s[k]}</p><p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
              {k === 'newEnquiries' && <p className="mt-1 text-xs text-slate-500">{[can(me, 'enquiries') && `${s.newAdmission} admission`, can(me, 'contact_enquiries') && `${s.newContact} contact`].filter(Boolean).join(' · ')}</p>}
            </Link>
            );
          })}
        </div>
      )}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {data?.recentEnq?.length > 0 && (
          <Card><h2 className="mb-3 font-display text-lg font-bold text-navy-900">Latest admission enquiries</h2>
            <ul className="divide-y divide-slate-100 text-sm">{data.recentEnq.map((e) => <li key={e.id} className="flex items-center justify-between gap-3 py-2"><span><b>{e.studentName}</b> <span className="text-slate-500">· {e.applyingClass}</span><br /><span className="font-mono text-xs text-slate-400">{e.ref}</span></span><Badge tone={e.status === 'new' ? 'gold' : 'slate'}>{e.status.replace('_', ' ')}</Badge></li>)}</ul>
            <Link href="/admin/inbox/enquiries" className="link mt-3 inline-block text-sm">View all →</Link></Card>
        )}
        {data?.recentContact?.length > 0 && (
          <Card><h2 className="mb-3 font-display text-lg font-bold text-navy-900">Latest contact messages</h2>
            <ul className="divide-y divide-slate-100 text-sm">{data.recentContact.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 py-2"><span><b>{m.name}</b>{m.subject && <span className="text-slate-500"> · {m.subject}</span>}<br /><span className="text-xs text-slate-500">{fmtDateTime(m.createdAt)}</span></span><Badge tone={m.status === 'new' ? 'blue' : 'slate'}>{m.status}</Badge></li>)}</ul>
            <Link href="/admin/inbox/contact_enquiries" className="link mt-3 inline-block text-sm">View all →</Link></Card>
        )}
        {data?.recent?.length > 0 && (
          <Card><h2 className="mb-3 font-display text-lg font-bold text-navy-900">Recent website updates</h2>
            <ul className="divide-y divide-slate-100 text-sm">{data.recent.map((a) => <li key={a.id} className="py-2"><p>{a.summary}</p><p className="text-xs text-slate-500">{a.userName} · {fmtDateTime(a.at)}</p></li>)}</ul>
            {can(me, 'activity') && <Link href="/admin/activity" className="link mt-3 inline-block text-sm">Full activity log →</Link>}</Card>
        )}
      </div>
    </>
  );
}

// ------------------------------------------------------------------ pages
export function PagesAdmin() {
  const me = useMe();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/admin/pages');
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const path = (p) => (p.slug === 'home' ? '/' : `/${p.slug}`);
  const create = async (e) => {
    e.preventDefault(); setErr('');
    try { const r = await api('/api/admin/pages', { method: 'POST', body: form }); window.open(`/${r.page.slug}?edit=1`, '_blank'); setForm(null); reload(); toast('Page created. Opening the visual editor…'); } catch (x) { setErr(x.message); }
  };
  const toggle = async (p) => { try { await api(`/api/admin/pages/${p.slug}`, { method: 'PATCH', body: { published: !p.published } }); reload(); } catch (x) { toast(x.message, 'error'); } };
  const del = async (p) => { if (!window.confirm(`Delete the page “${p.title}”?`)) return; try { await api(`/api/admin/pages/${p.slug}`, { method: 'DELETE' }); reload(); } catch (x) { toast(x.message, 'error'); } };
  return (
    <>
      <PageTitle title="Pages" sub="Every page is built from sections you can edit directly on the live site.">
        <button className="btn btn-primary" onClick={() => setForm({ title: '', slug: '' })}>+ New page</button>
      </PageTitle>
      <ErrorBox>{error}</ErrorBox>
      {form && (
        <Card className="mb-6"><form onSubmit={create} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div><label className="label">Page title</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div><label className="label">Address (optional)</label><div className="flex items-center gap-1"><span className="text-slate-400">/</span><input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto from title" /></div></div>
          <div className="flex gap-2"><button className="btn btn-primary">Create</button><button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button></div>
          {err && <div className="sm:col-span-3"><ErrorBox>{err}</ErrorBox></div>}
        </form></Card>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">Page</th><th className="px-3 py-2">Address</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Updated</th><th className="px-3 py-2 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {loading && <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-500">Loading…</td></tr>}
            {data?.items.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-medium text-slate-900">{p.title}{p.system && <span className="ml-2 text-xs text-slate-400">system</span>}</td>
                <td className="px-3 py-2 font-mono text-xs text-slate-500">{path(p)}</td>
                <td className="space-x-1 px-3 py-2">{p.published ? <Badge tone="green">Live</Badge> : <Badge tone="slate">Hidden</Badge>}{p.draft?.exists && <Badge tone={p.draft.pendingRequest ? 'blue' : 'gold'}>{p.draft.pendingRequest ? 'Awaiting approval' : 'Draft'}</Badge>}</td>
                <td className="px-3 py-2 text-slate-500">{fmtDate(p.updatedAt)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <a className="btn btn-gold btn-sm" href={`${path(p)}?edit=1`} target="_blank" rel="noopener noreferrer">✎ Edit visually</a>
                  {can(me, 'publish') && p.slug !== 'home' && <button className="btn btn-ghost btn-sm ml-1" onClick={() => toggle(p)}>{p.published ? 'Hide' : 'Show'}</button>}
                  {can(me, 'versions') && <Link className="btn btn-ghost btn-sm" href={`/admin/versions?resource=pages&docId=${p.slug}`}>History</Link>}
                  {can(me, 'publish') && !p.system && <button className="btn btn-ghost btn-sm text-red-600" onClick={() => del(p)}>Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ approvals
function show(f, v) {
  if (v === '' || v === null || v === undefined) return <i className="text-slate-400">empty</i>;
  if (f?.type === 'image') return <img src={thumbOf(v)} alt="" className="h-14 rounded" />; // eslint-disable-line @next/next/no-img-element
  if (f?.type === 'images') return `${v.length} image(s)`;
  if (f?.type === 'richtext') return <span className="line-clamp-4">{stripHtml(v)}</span>;
  if (f?.type === 'checkbox') return v ? 'Yes' : 'No';
  if (f?.type?.startsWith('date')) return fmtDate(v);
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 200);
  return String(v);
}

function ChangeDetail({ id, canReview, onDone }) {
  const toast = useToast();
  const { data, loading, error } = useFetch(`/api/admin/changes/${id}`);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const decide = async (decision) => {
    if (decision === 'reject' && !note.trim() && !window.confirm('Reject without a note? The editor will not know why.')) return;
    setBusy(true);
    try { await api(`/api/admin/changes/${id}`, { method: 'POST', body: { decision, note } }); toast(decision === 'approve' ? 'Approved and applied.' : 'Rejected.', decision === 'approve' ? 'success' : 'info'); onDone(); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  if (loading) return <p className="p-4 text-sm text-slate-500">Loading details…</p>;
  if (error) return <div className="p-4"><ErrorBox>{error}</ErrorBox></div>;
  const r = data.request;
  const cfg = RESOURCES[r.resource];
  return (
    <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 p-4 text-sm">
      {r.action === 'publish-page' && (
        <>
          <p>Page title: <b>{data.pageTitle?.after}</b>{data.pageTitle?.before !== data.pageTitle?.after && <span className="text-slate-500"> (was “{data.pageTitle?.before}”)</span>}</p>
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {data.sections?.map((s) => <li key={s.id + s.change} className="flex items-center justify-between gap-3 px-3 py-2"><span>{s.type} {s.title && <span className="text-slate-500">— {s.title}</span>}{s.visible === false && <Badge className="ml-2" tone="slate">hidden</Badge>}</span><Badge tone={{ added: 'green', changed: 'gold', removed: 'red', same: 'slate' }[s.change]}>{s.change}</Badge></li>)}
          </ul>
          <a className="btn btn-outline btn-sm" href={`/${r.docId === 'home' ? '' : r.docId}?preview=cr:${r._id || r.id}`} target="_blank" rel="noopener noreferrer">Preview the proposed page ↗</a>
        </>
      )}
      {(r.action === 'update' || r.action === 'create') && data.diff.length > 0 && (
        <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-left">
          <thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr><th className="px-3 py-1.5">Field</th><th className="px-3 py-1.5">Current</th><th className="px-3 py-1.5">Proposed</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{data.diff.map((d) => <tr key={d.name} className="align-top"><td className="px-3 py-2 font-medium">{d.label}</td><td className="px-3 py-2 text-slate-500">{r.action === 'create' ? '—' : show(d, d.before)}</td><td className="bg-emerald-50/60 px-3 py-2">{show(d, d.after)}</td></tr>)}</tbody>
        </table>
      )}
      {r.action === 'update' && data.diff.length === 0 && <p className="text-slate-500">No visible differences from the current version.</p>}
      {r.action === 'delete' && <p>This will <b className="text-red-600">delete</b> “{data.current?.[cfg?.titleField] || r.docId}”. It can be restored from Version History.</p>}
      {r.action === 'reorder' && <p>The display order of {cfg?.plural.toLowerCase()} will be changed.</p>}
      {r.action === 'publish-photos' && <p>New photos/videos are waiting in an album. <Link className="link" href={`/admin/gallery/${r.docId}`} target="_blank">Open the album to look at them ↗</Link></p>}
      {r.status !== 'pending' && <p className="text-slate-600">{r.status === 'approved' ? 'Approved' : 'Rejected'} by <b>{r.reviewedByName}</b> on {fmtDateTime(r.reviewedAt)}{r.reviewNote && <> — “{r.reviewNote}”</>}</p>}
      {r.status === 'pending' && canReview && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[14rem] flex-1"><label className="label">Note to the editor (optional)</label><input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} /></div>
          <button className="btn btn-primary" disabled={busy} onClick={() => decide('approve')}>✓ Approve &amp; publish</button>
          <button className="btn btn-outline text-red-700" disabled={busy} onClick={() => decide('reject')}>Reject</button>
        </div>
      )}
    </div>
  );
}

export function Approvals() {
  const me = useMe();
  const [tab, setTab] = useState('pending');
  const [open, setOpen] = useState(null);
  const { data, loading, error, reload } = useFetch(`/api/admin/changes?status=${tab}`);
  const canReview = can(me, 'approve');
  return (
    <>
      <PageTitle title="Approvals" sub={canReview ? 'Review changes submitted by content editors before they go live.' : 'The changes you have submitted and their status.'} />
      <div className="mb-4 flex gap-2">{['pending', 'approved', 'rejected'].map((t) => <button key={t} onClick={() => { setTab(t); setOpen(null); }} className={cn('btn btn-sm capitalize', tab === t ? 'btn-primary' : 'btn-outline')}>{t}{t === 'pending' && data?.pending ? ` (${data.pending})` : ''}</button>)}</div>
      <ErrorBox>{error}</ErrorBox>
      {loading && <p className="text-slate-500">Loading…</p>}
      {data && !data.items.length && <Card><p className="text-center text-slate-500">Nothing here{tab === 'pending' ? ' — all caught up! 🎉' : '.'}</p></Card>}
      <ul className="space-y-3">
        {data?.items.map((r) => (
          <li key={r.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <button className="flex w-full items-center gap-3 p-4 text-left hover:bg-slate-50" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
              <div className="min-w-0 flex-1"><p className="font-medium text-navy-900">{r.summary}</p><p className="text-xs text-slate-500">{resourceLabel(r.resource)} · {r.requestedByName} · {fmtDateTime(r.createdAt)}</p></div>
              <Badge tone={{ pending: 'gold', approved: 'green', rejected: 'red' }[r.status]}>{r.status}</Badge><span aria-hidden>{open === r.id ? '▾' : '▸'}</span>
            </button>
            {open === r.id && <ChangeDetail id={r.id} canReview={canReview} onDone={() => { setOpen(null); reload(); }} />}
          </li>
        ))}
      </ul>
    </>
  );
}

// ------------------------------------------------------------------ version history
function RevisionDetail({ id }) {
  const { data, loading } = useFetch(`/api/admin/revisions/${id}`);
  if (loading) return <p className="px-4 py-3 text-sm text-slate-500">Loading…</p>;
  const r = data?.revision;
  if (!r) return null;
  const cfg = RESOURCES[r.resource];
  if (r.resource === 'pages') {
    return <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm"><p className="mb-1 font-semibold">Title: {r.data?.title}</p><ol className="list-decimal pl-5 text-slate-600">{(r.data?.sections || []).map((s) => <li key={s.id}>{s.type}{s.content?.title ? ` — ${s.content.title}` : ''}{s.visible === false ? ' (hidden)' : ''}</li>)}</ol></div>;
  }
  const fields = cfg?.fields || [];
  return (
    <dl className="grid gap-x-6 gap-y-2 border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm sm:grid-cols-2">
      {(fields.length ? fields : Object.keys(r.data || {}).map((k) => ({ name: k, label: k }))).filter((f) => f.type !== 'manage').map((f) => <div key={f.name}><dt className="text-xs font-semibold uppercase text-slate-500">{f.label}</dt><dd className="break-words">{show(f, r.data?.[f.name])}</dd></div>)}
    </dl>
  );
}

export function Versions({ resource, docId }) {
  const toast = useToast();
  const [open, setOpen] = useState(null);
  const q = new URLSearchParams({ ...(resource && { resource }), ...(docId && { docId }) }).toString();
  const { data, loading, error, reload } = useFetch(`/api/admin/revisions${q ? `?${q}` : ''}`);
  const restore = async (r) => {
    if (!window.confirm(`Restore “${r.title}” to the version from ${fmtDateTime(r.at)}?`)) return;
    try { const out = await api('/api/admin/revisions', { method: 'POST', body: { id: r.id } }); toast(out.message || 'Restored.'); reload(); if (out.restoredTo === 'draft') window.open(`/${docId === 'home' ? '' : docId}?edit=1`, '_blank'); } catch (e) { toast(e.message, 'error'); }
  };
  const scoped = !!(resource && docId);
  const kindLabel = { create: 'Created', update: 'Edited', publish: 'Published', delete: 'Deleted', baseline: 'Original', restore: 'Restored' };
  return (
    <>
      <PageTitle title="Version history" sub={scoped ? `All saved versions of “${data?.items?.[0]?.title || docId}” (${resourceLabel(resource)}). Restore any earlier version.` : 'Every published change is kept. Open an item’s history to restore an earlier version.'}>
        {scoped && <Link href="/admin/versions" className="btn btn-outline">← All recent changes</Link>}
      </PageTitle>
      <ErrorBox>{error}</ErrorBox>
      {loading && <p className="text-slate-500">Loading…</p>}
      {data && !data.items.length && <Card><p className="text-slate-500">No versions recorded yet. They appear automatically when content is edited or published.</p></Card>}
      <ul className="space-y-2">
        {data?.items.map((r) => (
          <li key={r.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-navy-900">{r.title}</p>
                <p className="text-xs text-slate-500">{resourceLabel(r.resource)} · {kindLabel[r.action] || r.action} by {r.byName} · {r.action === 'baseline' ? 'before tracking began' : fmtDateTime(r.at)}{r.label && !['Created', 'Edited', 'Published'].includes(r.label) ? ` · ${r.label}` : ''}</p>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Hide' : 'Details'}</button>
              {scoped ? <button className="btn btn-primary btn-sm" onClick={() => restore(r)}>Restore this version</button> : <Link className="btn btn-outline btn-sm" href={`/admin/versions?resource=${r.resource}&docId=${encodeURIComponent(r.docId)}`}>History of this item</Link>}
            </div>
            {open === r.id && <RevisionDetail id={r.id} />}
          </li>
        ))}
      </ul>
      {scoped && resource === 'pages' && <p className="mt-4 text-sm text-slate-500">Restoring a page version loads it into the editor as a draft — review it, then publish.</p>}
    </>
  );
}

// ------------------------------------------------------------------ users & roles
export function Users() {
  const me = useMe();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/admin/users');
  const roles = useFetch('/api/admin/roles');
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const [secret, setSecret] = useState(null);
  const [matrix, setMatrix] = useState({});

  const create = async (e) => {
    e.preventDefault(); setErr('');
    try { const r = await api('/api/admin/users', { method: 'POST', body: form }); setSecret({ email: r.user.email, pw: r.temporaryPassword }); setForm(null); reload(); } catch (x) { setErr(x.message); }
  };
  const patch = async (u, body) => { try { const r = await api(`/api/admin/users/${u.id}`, { method: 'PUT', body }); if (r.temporaryPassword) setSecret({ email: u.email, pw: r.temporaryPassword }); reload(); } catch (x) { toast(x.message, 'error'); } };
  const del = async (u) => { if (!window.confirm(`Delete ${u.name}?`)) return; try { await api(`/api/admin/users/${u.id}`, { method: 'DELETE' }); reload(); } catch (x) { toast(x.message, 'error'); } };
  const perms = (r) => matrix[r.key] || r.permissions;
  const toggle = (r, p) => { const cur = perms(r); setMatrix({ ...matrix, [r.key]: cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p] }); };
  const saveRole = async (r) => { try { await api('/api/admin/roles', { method: 'PUT', body: { key: r.key, permissions: perms(r) } }); toast(`${r.name} permissions saved.`); roles.reload(); setMatrix((m) => { const n = { ...m }; delete n[r.key]; return n; }); } catch (x) { toast(x.message, 'error'); } };

  return (
    <>
      <PageTitle title="Users & roles"><button className="btn btn-primary" onClick={() => setForm({ name: '', email: '', role: 'content_editor', password: '' })}>+ Add user</button></PageTitle>
      <ErrorBox>{error}</ErrorBox>
      {secret && (
        <Card className="mb-6 border-gold-400 bg-gold-50"><p className="font-semibold text-navy-900">Temporary password for {secret.email}</p><p className="my-2 inline-block select-all rounded bg-white px-3 py-2 font-mono text-lg">{secret.pw}</p><p className="text-sm text-slate-600">Copy it now — it is shown only once. The user must choose a new password at first sign-in.</p><button className="btn btn-outline btn-sm mt-2" onClick={() => setSecret(null)}>I’ve copied it</button></Card>
      )}
      {form && (
        <Card className="mb-6"><form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Full name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
          <div><label className="label">Role</label><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{data?.roles.filter((r) => r.key !== 'super_admin' || me.role === 'super_admin').map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></div>
          <div><label className="label">Password (leave empty to generate one)</label><input className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="off" /></div>
          {err && <div className="sm:col-span-2"><ErrorBox>{err}</ErrorBox></div>}
          <div className="flex gap-2 sm:col-span-2"><button className="btn btn-primary">Create user</button><button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button></div>
        </form></Card>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">User</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Last sign-in</th><th className="px-3 py-2 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {loading && <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-500">Loading…</td></tr>}
            {data?.items.map((u) => (
              <tr key={u.id}>
                <td className="px-3 py-2"><b className="text-slate-900">{u.name}</b><br /><span className="text-xs text-slate-500">{u.email}</span></td>
                <td className="px-3 py-2"><select className="input py-1" value={u.role} onChange={(e) => patch(u, { role: e.target.value })} disabled={u.role === 'super_admin' && me.role !== 'super_admin'} aria-label={`Role of ${u.name}`}>{data.roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></td>
                <td className="px-3 py-2">{u.active ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Disabled</Badge>}{u.lockUntil && new Date(u.lockUntil) > new Date() && <Badge tone="red" className="ml-1">Locked</Badge>}</td>
                <td className="px-3 py-2 text-slate-500">{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : 'Never'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <button className="btn btn-ghost btn-sm" onClick={() => patch(u, { active: !u.active })} disabled={u.id === me.id}>{u.active ? 'Disable' : 'Enable'}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => window.confirm(`Reset the password for ${u.name}?`) && patch(u, { resetPassword: true })}>Reset password</button>
                  <button className="btn btn-ghost btn-sm text-red-600" onClick={() => del(u)} disabled={u.id === me.id}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-1 mt-10 font-display text-2xl font-bold text-navy-900">Role permissions</h2>
      <p className="mb-4 text-sm text-slate-600">Choose what each role can do. {me.role !== 'super_admin' && <b>Only a Super Admin can change these.</b>}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {roles.data?.roles.map((r) => {
          const locked = r.key === 'super_admin' || me.role !== 'super_admin';
          const cur = perms(r);
          return (
            <Card key={r.key}>
              <div className="mb-3 flex items-start justify-between gap-3"><div><h3 className="font-display text-lg font-bold text-navy-900">{r.name}</h3><p className="text-xs text-slate-500">{r.description}</p></div>{!locked && matrix[r.key] && <button className="btn btn-primary btn-sm" onClick={() => saveRole(r)}>Save</button>}</div>
              <div className="grid gap-1 text-sm sm:grid-cols-2">
                {[...MODULES, ...FLAGS].map((p) => <label key={p.key} className={cn('flex items-center gap-2', locked && 'opacity-70')}><input type="checkbox" checked={cur.includes(p.key)} disabled={locked} onChange={() => toggle(r, p.key)} className="rounded border-slate-300 text-navy-700" />{p.label}</label>)}
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}

// ------------------------------------------------------------------ backup
export function Backup() {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const restore = async () => {
    setBusy(true); setMsg('');
    try {
      const backup = JSON.parse(await file.text());
      const r = await api('/api/admin/backup', { method: 'POST', body: { backup, confirm } });
      toast('Website restored. Reloading…'); setMsg(`Restored. A safety copy of the previous data was saved as ${r.safetyBackup}.`);
      setTimeout(() => { window.location.href = '/admin/login'; }, 2500);
    } catch (e) { setMsg(e instanceof SyntaxError ? 'That file is not valid JSON.' : e.message); } finally { setBusy(false); }
  };
  return (
    <>
      <PageTitle title="Backup & restore" sub="Keep a copy of all website content, settings and user accounts." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl font-bold text-navy-900">Download a backup</h2>
          <p className="my-3 text-sm text-slate-600">Includes every page, notice, enquiry, setting and user account (with hashed passwords). Uploaded photos and PDFs live in the server’s uploads folder — back that folder up too (see the README).</p>
          <p className="mb-4 rounded-lg bg-gold-50 px-3 py-2 text-sm text-gold-900">⚠ The file contains private data (enquiries, password hashes). Store it somewhere safe.</p>
          <a className="btn btn-primary" href="/api/admin/backup" download>⬇ Download backup (.json)</a>
          <p className="mt-4 text-xs text-slate-500">Automatic daily backups: run <code>npm run backup</code> from a scheduled job (see README).</p>
        </Card>
        <Card>
          <h2 className="font-display text-xl font-bold text-navy-900">Restore from a backup</h2>
          <p className="my-3 text-sm text-slate-600">This <b>replaces</b> the current website data with the backup. A safety copy of the current data is saved first.</p>
          <input type="file" accept="application/json,.json" onChange={(e) => setFile(e.target.files?.[0] || null)} className="mb-3 block w-full text-sm" />
          <label className="label">Type RESTORE to confirm</label>
          <input className="input mb-3 max-w-xs" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <div><button className="btn btn-danger" disabled={!file || confirm !== 'RESTORE' || busy} onClick={restore}>{busy ? 'Restoring…' : 'Restore website'}</button></div>
          {msg && <p className="mt-3 text-sm text-slate-700">{msg}</p>}
        </Card>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ activity log
const ACTIONS = ['login', 'login-failed', 'create', 'update', 'delete', 'draft', 'publish', 'discard', 'submit', 'approve', 'reject', 'restore', 'reorder', 'upload', 'export', 'enquiry', 'backup', 'password'];
export function Activity() {
  const [q, setQ] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), ...(q && { q }), ...(action && { action }) });
  const { data, loading, error } = useFetch(`/api/admin/activity?${params}`);
  return (
    <>
      <PageTitle title="Activity log" sub="Who changed what, and when." />
      <div className="mb-4 flex flex-wrap gap-2">
        <input type="search" className="input max-w-xs" placeholder="Search user or description…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input w-auto" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}><option value="">All actions</option>{ACTIONS.map((a) => <option key={a}>{a}</option>)}</select>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">When</th><th className="px-3 py-2">Who</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">What</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {loading && <tr><td colSpan={4} className="px-3 py-8 text-center text-slate-500">Loading…</td></tr>}
            {data?.items.map((a) => <tr key={a.id}><td className="whitespace-nowrap px-3 py-2 text-slate-500">{fmtDateTime(a.at)}</td><td className="px-3 py-2">{a.userName}</td><td className="px-3 py-2"><Badge tone={a.action === 'delete' || a.action === 'login-failed' || a.action === 'reject' ? 'red' : 'navy'}>{a.action}</Badge></td><td className="px-3 py-2">{a.summary}</td></tr>)}
          </tbody>
        </table>
      </div>
      {data?.pages > 1 && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button>Page {page} of {data.pages}<button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Older →</button></div>}
    </>
  );
}

// ------------------------------------------------------------------ account
export function Account({ force }) {
  const toast = useToast();
  const [v, setV] = useState({ current: '', next: '', again: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setMsg('');
    if (v.next !== v.again) { setMsg('The two new passwords do not match.'); return; }
    setBusy(true);
    try { await api('/api/auth/password', { method: 'POST', body: { current: v.current, next: v.next } }); toast('Password changed.'); setTimeout(() => { window.location.href = '/admin'; }, 800); } catch (x) { setMsg(x.message); } finally { setBusy(false); }
  };
  return (
    <>
      <PageTitle title="My account" />
      <Card className="max-w-md">
        {force && <p className="mb-4 rounded-lg bg-gold-50 px-3 py-2 text-sm text-gold-900">For your security, please choose a new password before continuing.</p>}
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">Current password</label><input type="password" autoComplete="current-password" className="input" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} required /></div>
          <div><label className="label">New password</label><input type="password" autoComplete="new-password" className="input" value={v.next} onChange={(e) => setV({ ...v, next: e.target.value })} required /><p className="mt-1 text-xs text-slate-500">At least 10 characters, with letters and numbers.</p></div>
          <div><label className="label">Repeat new password</label><input type="password" autoComplete="new-password" className="input" value={v.again} onChange={(e) => setV({ ...v, again: e.target.value })} required /></div>
          <ErrorBox>{msg}</ErrorBox>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
        </form>
      </Card>
    </>
  );
}
