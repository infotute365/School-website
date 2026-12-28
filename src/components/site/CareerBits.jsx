'use client';
import { useState } from 'react';
import { TrackBox } from './TrackBits.jsx';
import { PublicForm } from './PublicForm.jsx';
import { JOB_APPLY_FIELDS, VACANCY_SUBSCRIBE_FIELDS } from '@/lib/forms.js';
import { VACANCY_STATES, VACANCY_CLASS, vacancyState, vacancyDaysLeft, vacancyClosingSoon } from '@/lib/careers.js';
import { cn, fmtDateTime } from '@/lib/utils.js';

export function VacancyBadge({ v, className }) {
  const s = vacancyState(v);
  const soon = vacancyClosingSoon(v);
  const d = vacancyDaysLeft(v);
  return <span className={cn('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white', soon ? 'bg-amber-600' : VACANCY_CLASS[s], className)}>{soon ? (d <= 0 ? 'Closes today' : `Closing in ${d} day${d === 1 ? '' : 's'}`) : VACANCY_STATES[s].label}</span>;
}

export function LastDate({ v }) {
  return <span className={cn(vacancyClosingSoon(v) && 'font-bold text-amber-700')}>{fmtDateTime(v.closingDate)}</span>;
}

export function ApplyForm({ vacancyId }) {
  const [done, setDone] = useState(null);
  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" role="status">
        <h3 className="font-display text-xl font-bold text-emerald-900">Thank you, your application has been received.</h3>
        <p className="mt-1 text-sm text-emerald-900/80">A confirmation has been sent to your email. Shortlisted candidates will be contacted by the school office.</p>
        <TrackBox code={done.track} />
      </div>
    );
  }
  return <PublicForm fields={JOB_APPLY_FIELDS} endpoint="/api/public/job-apply" extra={{ vacancy: vacancyId || '' }} submitLabel="Submit application" onSuccess={setDone} footnote="Your details and CV are used only for recruitment and are visible only to the school's HR staff." />;
}

export function VacancySubscribe() {
  const [done, setDone] = useState(false);
  if (done) return <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900" role="status">You are subscribed. We will email you when a new vacancy is published. Every email has an unsubscribe link.</p>;
  return <PublicForm fields={VACANCY_SUBSCRIBE_FIELDS} endpoint="/api/public/vacancy-subscribe" submitLabel="Subscribe" onSuccess={() => setDone(true)} />;
}
