'use client';
import { useState } from 'react';
import { TrackBox } from './TrackBits.jsx';
import { PublicForm } from './PublicForm.jsx';
import { TENDER_QUERY_FIELDS, TENDER_SUBSCRIBE_FIELDS } from '@/lib/forms.js';

export function TenderQueryForm({ tenderId }) {
  const [done, setDone] = useState(null);
  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" role="status">
        <h3 className="font-display text-xl font-bold text-emerald-900">Thank you, we have received your message.</h3>
        <p className="mt-1 text-sm text-emerald-900/80">The school office will reply to the email you gave. Answers to common queries may also be published as a corrigendum on this page.</p>
        <TrackBox code={done.track} />
      </div>
    );
  }
  return <PublicForm fields={TENDER_QUERY_FIELDS} endpoint="/api/public/tender-query" extra={{ tender: tenderId }} submitLabel="Send" onSuccess={setDone} footnote="Price bids are not accepted through this form. Submit bids as described in the tender notice." />;
}

export function TenderSubscribe() {
  const [done, setDone] = useState(false);
  if (done) return <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900" role="status">You are subscribed. We will email you when a new tender is published. Every email has an unsubscribe link.</p>;
  return <PublicForm fields={TENDER_SUBSCRIBE_FIELDS} endpoint="/api/public/tender-subscribe" submitLabel="Subscribe" onSuccess={() => setDone(true)} />;
}

export function PrintButton() {
  return <button type="button" className="btn btn-outline btn-sm print:hidden" onClick={() => window.print()}>🖨 Print notice</button>;
}
