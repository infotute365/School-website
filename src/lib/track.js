// Tracking numbers: one random code per submission. The prefix tells the system which kind of submission it is,
// so visitors only type the number. Pure module (safe for client components).
export const TRACK_KINDS = {
  ADM: { kind: 'enquiries', label: 'Admission application', terminal: ['converted', 'rejected'] },
  MSG: { kind: 'contact', label: 'Contact message', terminal: ['closed'] },
  TQ: { kind: 'tender_queries', label: 'Tender query / expression of interest', terminal: ['closed'] },
  JOB: { kind: 'job_applications', label: 'Job application', terminal: ['selected', 'rejected'] },
};
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 symbols: no 0/O/1/I confusion, no modulo bias

export function newTrackCode(prefix) {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return `${prefix}-${[...bytes].map((b) => ALPHABET[b & 31]).join('')}`;
}

/** "adm k7m3 q9xp", "ADM-K7M3Q9XP" → { prefix:'ADM', code:'ADM-K7M3Q9XP' }; null if it is not a tracking number. */
export function parseTrack(input) {
  const s = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = /^(ADM|MSG|TQ|JOB)([A-Z0-9]{8})$/.exec(s);
  if (!m || [...m[2]].some((c) => !ALPHABET.includes(c))) return null;
  return { prefix: m[1], code: `${m[1]}-${m[2]}` };
}

// Public wording and the steps shown on the timeline, per kind.
const STEPS = {
  ADM: [['new', 'Received'], ['contacted', 'Contacted'], ['under_process', 'Under process'], ['converted', 'Admission confirmed']],
  MSG: [['new', 'Received'], ['replied', 'Replied'], ['closed', 'Closed']],
  TQ: [['new', 'Received'], ['replied', 'Replied'], ['closed', 'Closed']],
  JOB: [['new', 'Received'], ['shortlisted', 'Shortlisted'], ['interview', 'Interview'], ['selected', 'Selected']],
};
const EXTRA = { rejected: { ADM: 'Closed', JOB: 'Not selected' } };

export function publicStatus(prefix, status) {
  if (status === 'rejected') return EXTRA.rejected[prefix] || 'Closed';
  return (STEPS[prefix].find(([v]) => v === status) || [, 'Received'])[1];
}
export function trackSteps(prefix, status) {
  const steps = STEPS[prefix];
  let idx = steps.findIndex(([v]) => v === status);
  if (status === 'rejected') { idx = steps.length; return [...steps.slice(0, -1).map(([, l]) => ({ label: l, done: false })), { label: publicStatus(prefix, 'rejected'), done: true, current: true, ended: true }]; }
  if (idx < 0) idx = 0;
  return steps.map(([, l], i) => ({ label: l, done: i <= idx, current: i === idx }));
}
export const isTerminal = (prefix, status) => TRACK_KINDS[prefix].terminal.includes(status);

/** Email body line when staff change a status. */
export function statusEmailText(prefix, status, ctx = '') {
  const c = ctx ? ` (${ctx})` : '';
  const m = {
    ADM: { contacted: `The admission office has contacted you about your application${c}.`, under_process: `Your admission application${c} is now under process.`, converted: `Good news: your admission${c} has been confirmed. The office will share the next steps.`, rejected: `Your admission application${c} has been closed. Please contact the office for details.` },
    MSG: { replied: `We have replied to your message${c}.`, closed: `Your message${c} has been marked as resolved.` },
    TQ: { replied: `We have replied to your query${c}.`, closed: `Your query${c} has been closed.` },
    JOB: { shortlisted: `Your application${c} has been shortlisted. We will contact you shortly.`, interview: `You are invited for an interview${c}. The school office will contact you with the date and time.`, selected: `Congratulations! You have been selected${c}. The school office will contact you with the next steps.`, rejected: `Thank you for applying${c}. After careful consideration we will not be taking your application forward at this time.` },
  };
  return m[prefix]?.[status] || '';
}
