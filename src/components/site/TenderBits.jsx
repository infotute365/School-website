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

const RRow = ({ k, v }) => (v ? <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k}</dt><dd className="mt-0.5 text-slate-900">{v}</dd></div> : null);

/** The Awarded / Cancelled panel. Used on the public tender page and in the admin result preview. */
export function TenderResultBox({ t }) {
  if (t.outcome === 'awarded') {
    return (
      <div className="rounded-xl border border-violet-200 bg-violet-50 p-5 text-sm">
        <p className="font-display text-lg font-bold text-violet-900">Awarded</p>
        <dl className="mt-2 grid gap-3 sm:grid-cols-3"><RRow k="Awarded to" v={t.awardee} /><RRow k="Amount" v={t.awardAmount} /><RRow k="Date" v={t.awardDate && fmtDate(t.awardDate)} /></dl>
        {t.awardNotice && <a href={t.awardNotice} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-3">⬇ Award notice</a>}
      </div>
    );
  }
  if (t.outcome === 'cancelled') {
    return <div className="rounded-xl border border-slate-300 bg-slate-100 p-5 text-sm"><p className="font-display text-lg font-bold text-slate-800">Tender cancelled</p>{t.cancelReason && <p className="mt-1 text-slate-700">{t.cancelReason}</p>}</div>;
  }
  return null;
}
