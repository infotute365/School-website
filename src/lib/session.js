// Academic-session helpers (pure, client-safe). A session runs from `startMonth` of its start year
// to the day before the same month a year later, e.g. 2026-27 with April start = 1 Apr 2026 – 31 Mar 2027.
export function parseStartYear(label) {
  const m = String(label || '').match(/(20\d\d|19\d\d)/);
  return m ? parseInt(m[1], 10) : null;
}

export function sessionOf(general = {}) {
  const startYear = parseStartYear(general.academicYear);
  if (!startYear || general.sessionFilter === false || general.sessionFilter === 'false') return null;
  const sm = Math.min(12, Math.max(1, parseInt(general.sessionStartMonth || '4', 10) || 4));
  const start = new Date(Date.UTC(startYear, sm - 1, 1));
  const end = new Date(Date.UTC(startYear + 1, sm - 1, 1) - 1);
  const yy = String((startYear + 1) % 100).padStart(2, '0');
  const label = sm === 1 ? String(startYear) : `${startYear}-${yy}`;
  // every way an admin might have typed the same year in the "Academic year" field of a record
  const variants = [...new Set([label, String(general.academicYear || '').trim(), `${startYear}-${startYear + 1}`, `${startYear}-${yy}`, String(startYear)])].filter(Boolean);
  return { label, startYear, startMonth: sm, start, end, variants };
}

/** Mongo filter for a single date field inside the session ({} when filtering is off). */
export const inSession = (r, field) => (r ? { [field]: { $gte: r.start, $lte: r.end } } : {});

/** Mongo filter for records that span dates (start + optional end) overlapping the session. */
export function overlapsSession(r, startField, endField) {
  if (!r) return {};
  return { $and: [{ [startField]: { $lte: r.end } }, { $or: [{ [endField]: { $gte: r.start } }, { [startField]: { $gte: r.start } }] }] };
}
