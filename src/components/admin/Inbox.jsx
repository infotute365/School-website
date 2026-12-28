'use client';
import { useState } from 'react';
import { api } from '@/lib/client.js';
import { fmtDateTime, fmtDate } from '@/lib/utils.js';
import { CLASS_OPTIONS, ENQUIRY_STATUSES } from '@/lib/resources.js';
import { APPLICATION_STATUSES } from '@/lib/careers.js';
import { Badge } from '@/components/ui.jsx';
import { Drawer } from '@/components/editor/EditorProvider.jsx';
import { useToast, useMe } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';
import { useFetch, PageTitle, ErrorBox, Guard } from './bits.jsx';

const CONTACT_STATUSES = [['new', 'New'], ['replied', 'Replied'], ['closed', 'Closed']];
const TONES = { shortlisted: 'amber', interview: 'purple', selected: 'green', new: 'blue', contacted: 'amber', under_process: 'amber', converted: 'green', rejected: 'slate', replied: 'green', closed: 'slate' };

function Detail({ kind, id, statuses, onClose, onChanged }) {
  const toast = useToast();
  const me = useMe();
  const { data, loading, error, reload } = useFetch(`/api/admin/inbox/${kind}/${id}`);
  const [status, setStatus] = useState(null);
  const [remark, setRemark] = useState('');
  const [notify, setNotify] = useState(false);
  const [pub, setPub] = useState(false);
  const [busy, setBusy] = useState(false);
  const d = data?.doc;
  const fields = kind === 'enquiries'
    ? [['Reference', d?.ref], ['Student', d?.studentName], ['Date of birth', d?.dob && fmtDate(d.dob)], ['Gender', d?.gender], ['Applying for', d?.applyingClass], ['Father', d?.fatherName], ['Mother', d?.motherName], ['Guardian', d?.guardianName], ['Phone', d?.phone], ['Email', d?.email], ['Address', d?.address], ['Previous school', d?.previousSchool], ['Heard about us via', d?.hearAbout], ['Other information', d?.message], ['Declaration accepted', d ? (d.declaration ? 'Yes' : 'No') : ''], ['Submitted', d && fmtDateTime(d.createdAt)]]
    : kind === 'tender_queries'
      ? [['Tender', d && [d.tenderNo, d.tenderTitle].filter(Boolean).join(' – ')], ['Type', d && (d.type === 'eoi' ? 'Expression of interest' : 'Pre-bid query')], ['Firm', d?.firm], ['Contact person', d?.name], ['Email', d?.email], ['Phone', d?.phone], ['Message', d?.message], ['Submitted', d && fmtDateTime(d.createdAt)]]
    : kind === 'job_applications'
      ? [['Applied for', d?.vacancyTitle], ['Name', d?.name], ['Email', d?.email], ['Phone', d?.phone], ['Qualification', d?.qualification], ['Experience (years)', d?.experience], ['Present organisation', d?.currentOrg], ['Cover note', d?.coverNote], ['Received', d && fmtDateTime(d.createdAt)]]
    : [['Name', d?.name], ['Email', d?.email], ['Phone', d?.phone], ['Subject', d?.subject], ['Message', d?.message], ['Submitted', d && fmtDateTime(d.createdAt)]];
  const allFields = d?.track ? [['Tracking number', d.track], ...fields] : fields;
  const corrig = async () => {
    if (!window.confirm('Publish this text publicly as a corrigendum on the tender page?')) return;
    try { await api(`/api/admin/inbox/${kind}/${id}/corrigendum`, { method: 'POST', body: { text: remark } }); toast('Published on the tender page.', 'success'); setRemark(''); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const save = async () => {
    setBusy(true);
    try {
      await api(`/api/admin/inbox/${kind}/${id}`, { method: 'PATCH', body: { status: status ?? undefined, remark: remark || undefined, notify: notify || undefined, public: pub || undefined } });
      toast(notify && status ? 'Saved. Email sent to the applicant.' : 'Saved.', 'success'); setNotify(false); setPub(false); setRemark(''); setStatus(null); reload(); onChanged();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!window.confirm('Delete this enquiry permanently?')) return;
    try { await api(`/api/admin/inbox/${kind}/${id}`, { method: 'DELETE' }); toast('Deleted.', 'success'); onChanged(); onClose(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <Drawer title={kind === 'enquiries' ? 'Admission enquiry' : kind === 'tender_queries' ? 'Tender query' : kind === 'job_applications' ? 'Job application' : 'Message'} onClose={onClose}>
      {loading && <p className="text-slate-500">Loading…</p>}
      <ErrorBox>{error}</ErrorBox>
      {d && (
        <div className="space-y-5">
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
            {allFields.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="font-semibold text-slate-500">{k}</dt><dd className="whitespace-pre-wrap break-words text-slate-900">{v}</dd></div>)}
          </dl>
          <div className="rounded-xl border border-slate-200 p-4">
            <label className="label" htmlFor="st">Status</label>
            <select id="st" className="input" value={status ?? d.status} onChange={(e) => setStatus(e.target.value)}>
              {statuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {kind === 'job_applications' && (
              <>
                <a className="btn btn-outline btn-sm mt-3" href={`/api/admin/cv/${id}`}>⬇ Download CV{d.cvName ? ` (${d.cvName})` : ''}</a>
              </>
            )}
            {status !== null && status !== d.status && status !== 'new' && d.email && (
              <label className="mt-3 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 rounded border-slate-300" /> Email the applicant about this status</label>
            )}
            <label className="label mt-3" htmlFor="rm">Add a follow-up remark</label>
            <textarea id="rm" className="input min-h-[5rem]" maxLength={1000} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="e.g. Called parent, visit scheduled for Monday" />
            <label className="mt-2 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} className="h-4 w-4 rounded border-slate-300" /> Show this remark to the applicant (on the Track page{d.email ? ', and in the status email' : ''})</label>
            {kind === 'tender_queries' && <button type="button" className="btn btn-outline btn-sm mt-2" disabled={!remark.trim()} onClick={corrig}>Post this text as a public corrigendum</button>}
            <div className="mt-3 flex gap-2">
              <button className="btn btn-primary" disabled={busy || (status === null && !remark.trim())} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
              {can(me, 'publish') && <button className="btn btn-ghost text-red-600" onClick={del}>Delete</button>}
            </div>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-navy-900">History</h3>
            {!(d.remarks || []).length && <p className="text-sm text-slate-500">No follow-up yet.</p>}
            <ul className="space-y-2">
              {[...(d.remarks || [])].reverse().map((r, i) => (
                <li key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <p className="text-slate-800">{r.text}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{r.by} · {fmtDateTime(r.at)}{r.from === 'applicant' && <b className="ml-2 rounded bg-navy-100 px-1.5 text-navy-800">Applicant reply</b>}{r.public && r.from !== 'applicant' && <b className="ml-2 rounded bg-emerald-100 px-1.5 text-emerald-800">Shown to applicant</b>}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Drawer>
  );
}

function InboxInner({ kind, initialStatus, initialVacancy }) {
  const isEnq = kind === 'enquiries';
  const isJob = kind === 'job_applications';
  const statuses = isEnq ? ENQUIRY_STATUSES : isJob ? APPLICATION_STATUSES : CONTACT_STATUSES;
  const [f, setF] = useState({ q: '', status: initialStatus || '', class: '', from: '', to: '', vacancy: initialVacancy || '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const sp = new URLSearchParams({ page: String(page) });
  for (const [k, v] of Object.entries(f)) if (v) sp.set(k, v);
  const { data, loading, error, reload } = useFetch(`/api/admin/inbox/${kind}?${sp}`);
  const set = (k, v) => { setF({ ...f, [k]: v }); setPage(1); };
  const exportUrl = `/api/admin/export/${kind}?${sp}`;
  return (
    <div>
      <PageTitle title={isEnq ? 'Admission enquiries' : kind === 'tender_queries' ? 'Tender queries and expressions of interest' : isJob ? 'Job applications' : 'Contact messages'} sub="Click a row to update the status and add follow-up remarks.">
        <a className="btn btn-outline" href={exportUrl}>{isJob ? 'Export to Excel (CSV)' : 'Export CSV'}</a>
      </PageTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        {statuses.map(([v, l]) => (
          <button key={v} onClick={() => set('status', f.status === v ? '' : v)} className={`rounded-full border px-3 py-1 text-sm ${f.status === v ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-navy-400'}`}>
            {l} <span className="opacity-70">({data?.counts?.[v] || 0})</span>
          </button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input type="search" className="input max-w-xs" placeholder="Search name, phone, email…" value={f.q} onChange={(e) => set('q', e.target.value)} aria-label="Search" />
        {isEnq && (
          <select className="input w-auto" value={f.class} onChange={(e) => set('class', e.target.value)} aria-label="Class">
            <option value="">All classes</option>{CLASS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )}
        <label className="flex items-center gap-1 text-sm text-slate-600">From <input type="date" className="input w-auto" value={f.from} onChange={(e) => set('from', e.target.value)} /></label>
        <label className="flex items-center gap-1 text-sm text-slate-600">To <input type="date" className="input w-auto" value={f.to} onChange={(e) => set('to', e.target.value)} /></label>
      </div>
      {f.vacancy && <p className="mb-3 text-sm text-slate-600">Showing applications for one vacancy. <button className="link" onClick={() => set('vacancy', '')}>Show all</button></p>}
      <ErrorBox>{error}</ErrorBox>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>{isEnq ? <><th className="px-3 py-2">Ref</th><th className="px-3 py-2">Student</th><th className="px-3 py-2">Class</th><th className="px-3 py-2">Phone</th></> : isJob ? <><th className="px-3 py-2">Name</th><th className="px-3 py-2">Applied for</th><th className="px-3 py-2">Phone</th></> : <><th className="px-3 py-2">Name</th><th className="px-3 py-2">Subject</th><th className="px-3 py-2">Phone</th></>}<th className="px-3 py-2">Received</th><th className="px-3 py-2">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !data && <tr><td colSpan={6} className="px-3 py-10 text-center text-slate-500">Loading…</td></tr>}
            {data && !data.items.length && <tr><td colSpan={6} className="px-3 py-10 text-center text-slate-500">No enquiries match.</td></tr>}
            {data?.items.map((r) => (
              <tr key={r.id} tabIndex={0} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(r.id)} onKeyDown={(e) => e.key === 'Enter' && setOpen(r.id)}>
                {isEnq ? <><td className="px-3 py-2 font-mono text-xs">{r.ref}</td><td className="px-3 py-2 font-medium">{r.studentName}</td><td className="px-3 py-2">{r.applyingClass}</td><td className="px-3 py-2">{r.phone}</td></> : <><td className="px-3 py-2 font-medium">{r.name}</td><td className="px-3 py-2">{isJob ? r.vacancyTitle : r.subject}</td><td className="px-3 py-2">{r.phone}</td></>}
                <td className="px-3 py-2 text-slate-600">{fmtDateTime(r.createdAt)}</td>
                <td className="px-3 py-2"><Badge tone={TONES[r.status] || 'slate'}>{statuses.find((s) => s[0] === r.status)?.[1] || r.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data?.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>{data.total} total</span>
          <div className="flex items-center gap-2">
            <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <span>Page {page} of {data.pages}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        </div>
      )}
      {open && <Detail kind={kind} id={open} statuses={statuses} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}

export default function Inbox({ kind, initialStatus, initialVacancy }) {
  return <Guard perm={kind}><InboxInner kind={kind} initialStatus={initialStatus} initialVacancy={initialVacancy} /></Guard>;
}
