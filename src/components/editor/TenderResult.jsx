'use client';
import { useEffect, useState } from 'react';
import { TENDER_RESULT_FIELDS } from '@/lib/resources.js';
import { api, errorMap, defaultsFor } from '@/lib/client.js';
import { can } from '@/lib/permissions.js';
import { tenderState } from '@/lib/tenders.js';
import { fmtDateTime } from '@/lib/utils.js';
import { FieldsForm } from './fields.jsx';
import { ApprovalNotice } from './RecordForm.jsx';
import { TenderBadge, TenderResultBox } from '@/components/site/TenderBits.jsx';
import { useMe, useToast } from '@/components/Toast.jsx';

// Separate "Record result" screen for a tender: choose Awarded / Cancelled, fill the result, preview, then publish.
export function TenderResult({ id, onDone, onCancel }) {
  const me = useMe();
  const toast = useToast();
  const [doc, setDoc] = useState(null);
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    api(`/api/admin/r/tenders/${id}`).then(({ doc: d }) => { setDoc(d); setValues(defaultsFor(TENDER_RESULT_FIELDS, d)); }).catch((e) => setMsg(e.message));
  }, [id]);

  const set = (k, v) => setValues((x) => ({ ...x, [k]: v }));
  const merged = doc && values ? { ...doc, ...values } : null;
  const state = doc ? tenderState(doc) : null;
  const early = state === 'open' || state === 'upcoming';

  const save = async () => {
    if (early && values.outcome && !window.confirm('This tender has not reached its closing date yet. Record the result anyway?')) return;
    setBusy(true); setMsg(''); setErrors({});
    try {
      const body = Object.fromEntries(TENDER_RESULT_FIELDS.map((f) => [f.name, values[f.name]]));
      const r = await api(`/api/admin/r/tenders/${id}`, { method: 'PUT', body });
      toast(r.pending ? 'Result submitted for administrator approval.' : values.outcome ? 'Result published.' : 'Result removed.', r.pending ? 'info' : 'success');
      onDone?.(r);
    } catch (e) { setMsg(e.message); setErrors(errorMap(e)); setPreview(false); } finally { setBusy(false); }
  };

  if (!values) return <div className="py-10 text-center text-sm text-slate-500">{msg || 'Loading…'}</div>;
  const outcome = values.outcome;
  const canPublish = can(me, 'publish');
  return (
    <div className="space-y-5">
      <ApprovalNotice />
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
        <p className="font-semibold text-slate-900">{doc.tenderNo ? `${doc.tenderNo} · ` : ''}{doc.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-slate-600"><TenderBadge t={doc} /> Closing {doc.closingDate ? fmtDateTime(doc.closingDate) : '—'}</p>
        {early && <p className="mt-2 rounded-lg bg-gold-50 px-3 py-2 text-xs text-gold-900">This tender is still {state}. You will be asked to confirm before saving a result.</p>}
      </div>
      {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{msg}</p>}

      {!preview ? (
        <>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Result">
            {[['awarded', '✔ Awarded'], ['cancelled', 'Cancelled'], ['', 'Not decided']].map(([v, l]) => (
              <button key={v || 'none'} type="button" role="radio" aria-checked={outcome === v} onClick={() => set('outcome', v)}
                className={`rounded-lg border-2 px-3 py-2 text-sm font-semibold transition ${outcome === v ? 'border-violet-600 bg-violet-50 text-violet-900' : 'border-slate-300 text-slate-600 hover:border-slate-400'}`}>{l}</button>
            ))}
          </div>
          {errors.outcome && <p className="text-xs text-red-600">{errors.outcome}</p>}
          <FieldsForm fields={TENDER_RESULT_FIELDS.filter((f) => f.name !== 'outcome')} values={values} onChange={set} errors={errors} />
          {!outcome && <p className="text-xs text-slate-500">“Not decided” removes any recorded result; the tender goes back to Closed (or Open).</p>}
        </>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Preview: what visitors will see</p>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="mb-3 font-display text-lg font-bold text-navy-900">{doc.title} <TenderBadge t={merged} /></h3>
            {outcome ? <TenderResultBox t={merged} /> : <p className="text-sm text-slate-500">No result is shown. The tender is {tenderState(merged)}.</p>}
          </div>
          <p className="text-xs text-slate-500">{canPublish ? 'Subscribers to tender alerts are emailed once when a result is published.' : 'An administrator must approve this before it appears.'}</p>
        </div>
      )}

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white/95 px-1 py-3 backdrop-blur">
        {!preview ? (
          <>
            <button type="button" className="btn btn-primary" onClick={() => { setErrors({}); setPreview(true); }}>Preview</button>
            <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : canPublish ? 'Publish result' : 'Submit for approval'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setPreview(false)}>← Back to edit</button>
          </>
        )}
      </div>
    </div>
  );
}
