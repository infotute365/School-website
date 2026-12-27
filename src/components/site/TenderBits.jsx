import { TENDER_STATES, STATE_CLASS, tenderState, daysLeft, closingSoon } from '@/lib/tenders.js';
import { cn, fmtDate, fmtDateTime } from '@/lib/utils.js';

export function TenderBadge({ t, className }) {
  const s = tenderState(t);
  return <span className={cn('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white', STATE_CLASS[s], className)}>{TENDER_STATES[s].label}</span>;
}

/** "6 days left" / "Closes today" for open tenders, else the closing date. */
export function ClosingCell({ t }) {
  const s = tenderState(t);
  const d = daysLeft(t);
  return (
    <>
      <span className={cn(closingSoon(t) && 'font-bold text-amber-700')}>{fmtDateTime(t.closingDate)}</span>
      {s === 'open' && d !== null && <small className={cn('block text-xs', closingSoon(t) ? 'font-semibold text-amber-700' : 'text-slate-500')}>{d <= 0 ? 'Closes today' : `${d} day${d === 1 ? '' : 's'} left`}</small>}
    </>
  );
}
export { fmtDate };
