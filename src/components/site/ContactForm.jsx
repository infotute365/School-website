'use client';
import { useState } from 'react';
import { TrackBox } from './TrackBits.jsx';
import { PublicForm } from './PublicForm.jsx';
import { CONTACT_FIELDS } from '@/lib/forms.js';

export default function ContactForm() {
  const [done, setDone] = useState(null);
  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center" role="status">
        <p className="text-4xl" aria-hidden>✅</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-emerald-900">Message sent</h2>
        <p className="mt-1 text-emerald-900/80">Thank you for contacting us. We will reply as soon as possible.</p>
        <TrackBox code={done.track} />
        <button className="btn btn-outline mt-4" onClick={() => setDone(null)}>Send another message</button>
      </div>
    );
  }
  return <PublicForm fields={CONTACT_FIELDS} endpoint="/api/public/contact" submitLabel="Send message" onSuccess={setDone} />;
}
