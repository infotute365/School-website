// Server-only: find a submission by tracking number and describe it for the public (no private data).
import { AdmissionEnquiry, ContactEnquiry, TenderQuery, JobApplication } from '@/models/index.js';
import { parseTrack, TRACK_KINDS, publicStatus, trackSteps, isTerminal } from './track.js';

export const TRACK_MODELS = { ADM: AdmissionEnquiry, MSG: ContactEnquiry, TQ: TenderQuery, JOB: JobApplication };
const first = (s) => String(s || '').trim().split(/\s+/)[0] || '';

export async function findByTrack(input) {
  const p = parseTrack(input);
  if (!p) return null;
  const doc = await TRACK_MODELS[p.prefix].findOne({ track: p.code });
  return doc ? { ...p, doc } : null;
}

export function describeTrack({ prefix, code, doc }) {
  const d = doc;
  const about = { ADM: `${first(d.studentName)} · ${d.applyingClass || ''}`, MSG: d.subject || 'Your message', TQ: [d.tenderNo, d.tenderTitle].filter(Boolean).join(' · '), JOB: d.vacancyTitle || 'General application' }[prefix];
  const events = [{ at: d.createdAt, label: 'Received' }];
  for (const r of d.remarks || []) {
    if (r.from === 'applicant') events.push({ at: r.at, label: 'You replied', text: r.text, mine: true });
    else if (r.public || r.status) events.push({ at: r.at, label: r.status ? publicStatus(prefix, r.status) : 'Message from the school', text: r.public ? r.text : undefined });
  }
  events.sort((a, b) => new Date(a.at) - new Date(b.at));
  return {
    code, type: TRACK_KINDS[prefix].label, name: first(d.name || d.fatherName || d.studentName), about: about.trim(),
    status: publicStatus(prefix, d.status), steps: trackSteps(prefix, d.status), events,
    canReply: !isTerminal(prefix, d.status) && (d.remarks || []).filter((r) => r.from === 'applicant').length < 10,
  };
}
