'use client';
import { useState } from 'react';
import Link from 'next/link';
import { PublicForm } from './PublicForm.jsx';
import { cn, fmtDateTime } from '@/lib/utils.js';

const LOOKUP = [{ name: 'code', label: 'Tracking number', type: 'text', required: true, max: 30, placeholder: 'e.g. ADM-K7M3Q9XP', wide: true }];
const REPLY = [{ name: 'message', label: 'Your reply', type: 'textarea', required: true, max: 1500, rows: 4, wide: true }];

/** Shown on every confirmation screen after a form is submitted. */
export function TrackBox({ code }) {
  if (!code) return null;
  return (
    <div className="mt-4 rounded-xl border border-emerald-300 bg-white p-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your tracking number</p>
      <p className="my-1 select-all font-mono text-2xl font-bold tracking-wider text-navy-900">{code}</p>
      <p className="text-sm text-slate-600">Keep it safe. Use it to <Link href={`/track?ref=${code}`} className="link font-semibold">track the status</Link> any time. We have also emailed it to you.</p>
    </div>
  );
}

export function TrackLookup({ initial = '' }) {
  const [t, setT] = useState(null);
  const [code, setCode] = useState(initial);
  return (
    <div className="space-y-6">
      {!t && <div className="card p-6 sm:p-8">
        <p className="mb-4 text-sm text-slate-600">Enter the tracking number you received after submitting your admission application, message, tender query or job application. We will find it for you.</p>
        <PublicForm fields={LOOKUP} endpoint="/api/public/track" submitLabel="Check status" initialValues={{ code: initial }} onSuccess={(r) => { setT(r.track); setCode(r.track.code); }} />
      </div>}
      {t && <TrackResult t={t} code={code} onChange={setT} onBack={() => setT(null)} />}
    </div>
  );
}

function TrackResult({ t, code, onChange, onBack }) {
  const [replied, setReplied] = useState(false);
  return (
    <div className="space-y-5">
      <div className="card p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.type}</p>
        <h2 className="mt-1 font-display text-xl font-bold text-navy-900">{t.about}</h2>
        <p className="font-mono text-sm text-slate-500">{t.code}</p>
        <p className="mt-3 inline-block rounded-full bg-navy-900 px-4 py-1 text-sm font-bold text-white">Status: {t.status}</p>
        <ol className="mt-6 flex flex-wrap gap-y-3" aria-label="Progress">
          {t.steps.map((s, i) => (
            <li key={i} className="flex min-w-[7rem] flex-1 flex-col items-center text-center text-xs">
              <span className={cn('grid h-8 w-8 place-items-center rounded-full border-2 text-sm font-bold', s.ended ? 'border-slate-500 bg-slate-500 text-white' : s.done ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-slate-400')}>{s.done ? '✓' : i + 1}</span>
              <span className={cn('mt-1 font-semibold', s.current ? 'text-navy-900' : s.done ? 'text-slate-700' : 'text-slate-400')}>{s.label}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="card p-6 sm:p-8">
        <h3 className="mb-3 font-display text-lg font-bold text-navy-900">Updates</h3>
        <ol className="space-y-4 border-l-4 border-gold-400 pl-4">
          {t.events.map((e, i) => (
            <li key={i} className="text-sm"><p className="font-semibold text-navy-900">{e.label}</p><p className="text-xs text-slate-500">{fmtDateTime(e.at)}</p>{e.text && <p className={cn('mt-1 whitespace-pre-wrap rounded-lg px-3 py-2', e.mine ? 'bg-navy-50 text-navy-900' : 'bg-slate-50 text-slate-800')}>{e.text}</p>}</li>
          ))}
        </ol>
      </div>
      {t.canReply && (
        <div className="card p-6 sm:p-8">
          <h3 className="font-display text-lg font-bold text-navy-900">Reply to the school</h3>
          <p className="mb-4 mt-1 text-sm text-slate-600">If the school asked you a question or you want to add information, write it here.</p>
          {replied && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-900" role="status">Your reply has been sent.</p>}
          <PublicForm key={t.events.length} fields={REPLY} endpoint="/api/public/track-reply" extra={{ code }} submitLabel="Send reply" onSuccess={(r) => { onChange(r.track); setReplied(true); }} />
        </div>
      )}
      <button className="btn btn-outline btn-sm" onClick={onBack}>← Check another number</button>
    </div>
  );
}
