'use client';
import { useState } from 'react';
import Link from 'next/link';
import { TrackBox } from './TrackBits.jsx';
import { PublicForm } from './PublicForm.jsx';
import { ADMISSION_LAYOUT } from '@/lib/forms.js';

export default function AdmissionForm({ school }) {
  const [done, setDone] = useState(null);
  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center" role="status">
        <p className="text-5xl" aria-hidden>🎉</p>
        <h2 className="mt-3 font-display text-2xl font-bold text-emerald-900">Thank you! Your enquiry has been received.</h2>
        <p className="mt-2 text-emerald-900/80">Your enquiry reference number is</p>
        <p className="my-3 inline-block rounded-xl bg-white px-6 py-3 font-mono text-2xl font-bold tracking-wider text-navy-900 shadow">{done.ref}</p>
        <TrackBox code={done.track} />
        <p className="mt-4 text-sm text-emerald-900/80">Please keep it for future correspondence. {school} will contact you shortly. A confirmation email has also been sent to you.</p>
        <div className="mt-6 flex justify-center gap-3"><Link href="/" className="btn btn-primary">Back to home</Link><button className="btn btn-outline" onClick={() => setDone(null)}>Submit another enquiry</button></div>
      </div>
    );
  }
  return <PublicForm fields={ADMISSION_LAYOUT} endpoint="/api/public/admission" submitLabel="Submit Registration" wideSubmit footnote="Fields marked * are compulsory. Please verify all details before submitting." onSuccess={setDone} />;
}
