// Tender status is derived from the dates; admins only decide Awarded / Cancelled.
export const TENDER_STATES = {
  upcoming: { label: 'Upcoming', tone: 'orange' },
  open: { label: 'Open', tone: 'green' },
  closed: { label: 'Closed', tone: 'red' },
  awarded: { label: 'Awarded', tone: 'purple' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
};
export const STATE_CLASS = { upcoming: 'bg-amber-600', open: 'bg-emerald-600', closed: 'bg-red-700', awarded: 'bg-violet-700', cancelled: 'bg-slate-500' };

export function tenderState(t, now = new Date()) {
  if (t.outcome === 'awarded') return 'awarded';
  if (t.outcome === 'cancelled') return 'cancelled';
  const close = t.closingDate ? new Date(t.closingDate) : null;
  if (close && close < now) return 'closed';
  if (t.publishDate && new Date(t.publishDate) > now) return 'upcoming';
  return 'open';
}
/** Whole days until closing (ceil); negative once closed. null without a closing date. */
export function daysLeft(t, now = new Date()) {
  if (!t.closingDate) return null;
  return Math.ceil((new Date(t.closingDate) - now) / 86400000);
}
export const closingSoon = (t, now = new Date()) => tenderState(t, now) === 'open' && daysLeft(t, now) !== null && daysLeft(t, now) <= 3;
