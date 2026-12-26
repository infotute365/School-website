'use client';
import { useState } from 'react';
import { PublicForm } from './PublicForm.jsx';
import { ALUMNI_FIELDS } from '@/lib/forms.js';

export default function AlumniForm() {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center" role="status">
        <p className="text-4xl" aria-hidden>🎓</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-emerald-900">Thank you!</h2>
        <p className="mt-1 text-emerald-900/80">Your details have been received. They will appear on the alumni page once the school office approves them.</p>
      </div>
    );
  }
  return <PublicForm fields={ALUMNI_FIELDS} endpoint="/api/public/alumni" submitLabel="Submit my details" onSuccess={() => setDone(true)} />;
}
