// Renderers for the layout builder: Container → Rows → Columns → Blocks (text, table, alert, cards …).
import { SectionHeading, LinkButton, Img, RichText } from '@/components/ui.jsx';
import { cn, safeUrl } from '@/lib/utils.js';
import { columnCount } from '@/lib/blocks.js';
import { rowGrid, hideClasses, reverseClass, blockScreen } from '@/lib/screens.js';

const DOTS = ['#a855f7', '#3b82f6', '#14b8a6', '#22c55e', '#f59e0b', '#f97316', '#f43f5e', '#06b6d4'];
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

const GRID = {
  '1': 'grid-cols-1', '2': 'md:grid-cols-2', '3': 'md:grid-cols-3', '4': 'sm:grid-cols-2 lg:grid-cols-4',
  '2-1': 'md:grid-cols-[2fr_1fr]', '1-2': 'md:grid-cols-[1fr_2fr]', '1-2-1': 'md:grid-cols-[1fr_2fr_1fr]',
};
const GAP = { sm: 'gap-3', md: 'gap-6', lg: 'gap-10' };
const VALIGN = { start: 'items-start', center: 'items-center', stretch: 'items-stretch' };

// ---------------------------------------------------------------- table
function money(v) {
  if (v === '' || v == null) return '—';
  const n = String(v).replace(/[₹,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(n) ? `₹ ${Number(n).toLocaleString('en-IN')}` : v;
}

function Cell({ type, v: raw, row }) {
  const link = raw && typeof raw === 'object' && raw.u ? raw : null;
  const text = raw && typeof raw === 'object' ? raw.t : raw;
  const v = link ? (
    <a href={safeUrl(link.u)} {...(link.n ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="font-semibold text-navy-700 underline decoration-gold-500 decoration-2 underline-offset-2 hover:text-navy-900">{text || link.u}</a>
  ) : text;
  if (type === 'currency' && !link) return <span className="font-semibold tabular-nums">{money(v)}</span>;
  if (type === 'badge') return text || link ? <span className="inline-flex items-center rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-800">{v}</span> : <>—</>;
  if (type === 'dot') return <span className="inline-flex items-center gap-2.5"><i className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DOTS[row % DOTS.length] }} aria-hidden />{v}</span>;
  return <>{v}</>;
}

const TABLE = {
  gradient: {
    wrap: 'overflow-hidden rounded-2xl bg-white shadow-card', table: '',
    thead: 'bg-gradient-to-r from-navy-900 to-navy-700 text-white', th: 'px-5 py-4 text-xs font-bold uppercase tracking-wider sm:text-sm', sub: 'mt-0.5 block text-xs font-medium normal-case tracking-normal text-gold-300',
    tr: 'border-b border-slate-100', td: 'px-5 py-3.5',
  },
  minimal: {
    wrap: '', table: '', thead: '', th: 'border-b-2 border-gold-500 px-3 py-3 text-xs font-bold uppercase tracking-wider text-navy-700 sm:text-sm', sub: 'mt-0.5 block text-xs font-medium normal-case tracking-normal text-slate-500',
    tr: 'border-b border-slate-200', td: 'px-3 py-3',
  },
  grid: {
    wrap: '', table: 'border border-slate-300', thead: 'bg-navy-50', th: 'border border-slate-300 px-3 py-2.5 text-sm font-bold text-navy-900', sub: 'block text-xs font-medium text-slate-500',
    tr: '', td: 'border border-slate-300 px-3 py-2.5',
  },
  cards: {
    wrap: '', table: 'border-separate [border-spacing:0_8px]', thead: '', th: 'px-4 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500', sub: 'block text-[11px] font-medium normal-case tracking-normal text-slate-400',
    tr: '', td: 'bg-slate-50 px-4 py-3.5 first:rounded-l-xl last:rounded-r-xl',
  },
};

export function TableBlock({ b }) {
  const t = b.table || {};
  const heads = t.headers || [];
  if (!heads.length) return null;
  const k = TABLE[b.tableStyle] || TABLE.gradient;
  return (
    <div>
      {(b.tableTitle || b.tableSubtitle) && <p className="mb-3 text-left font-display text-lg font-bold text-navy-900">{b.tableTitle} {b.tableSubtitle && <span className="text-sm font-normal text-slate-500">{b.tableSubtitle}</span>}</p>}
      <div className={k.wrap}>
        <div className="overflow-x-auto">
          <table className={cn('w-full min-w-[480px] border-collapse text-sm', k.table)}>
            <thead className={k.thead}>
              <tr>{heads.map((h, i) => <th key={i} scope="col" className={cn(k.th, ALIGN[h.align])}>{h.label}{h.sub && <span className={k.sub}>{h.sub}</span>}</th>)}</tr>
            </thead>
            <tbody>
              {(t.rows || []).map((row, r) => (
                <tr key={r} className={cn(k.tr, b.zebra && b.tableStyle !== 'cards' && r % 2 === 1 && 'bg-slate-50/80')}>
                  {heads.map((h, c) => (
                    <td key={c} className={cn(k.td, ALIGN[h.align], c === 0 && 'font-bold text-navy-900', c > 0 && 'text-slate-700')}><Cell type={h.type} v={row[c] ?? ''} row={r} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(b.footLeft || b.footRight) && b.tableStyle === 'gradient' && <div className="flex flex-wrap justify-between gap-2 bg-slate-50 px-5 py-2.5 text-xs text-slate-500"><span>{b.footLeft}</span><span>{b.footRight}</span></div>}
      </div>
      {(b.footLeft || b.footRight) && b.tableStyle !== 'gradient' && <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-500"><span>{b.footLeft}</span><span>{b.footRight}</span></div>}
    </div>
  );
}

// ---------------------------------------------------------------- alert, cards, rules
const TONES = {
  warning: ['border-orange-500 bg-gradient-to-r from-orange-50 to-amber-50 text-orange-950', 'text-orange-600'],
  info: ['border-sky-500 bg-sky-50 text-sky-950', 'text-sky-600'],
  success: ['border-emerald-500 bg-emerald-50 text-emerald-950', 'text-emerald-600'],
  danger: ['border-red-500 bg-red-50 text-red-950', 'text-red-600'],
};
const Bang = ({ cls }) => <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold', cls)} aria-hidden>!</span>;

function AlertBlock({ b }) {
  if (!b.alertTitle && !b.alertText) return null;
  const [box, icon] = TONES[b.alertTone] || TONES.warning;
  return (
    <div role="note" className={cn('flex gap-3 rounded-2xl border-l-[6px] px-5 py-4 text-left shadow-sm', box)}>
      <Bang cls={cn('border-current', icon)} />
      <div>{b.alertTitle && <p className="text-base font-semibold">{b.alertTitle}</p>}{b.alertText && <p className="text-sm opacity-80">{b.alertText}</p>}</div>
    </div>
  );
}

const ICON_TONE = { blue: 'bg-sky-100', green: 'bg-emerald-100', red: 'bg-red-100', amber: 'bg-amber-100', purple: 'bg-violet-100' };
const CARD_COLS = { 1: 'grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' };

function InfoCards({ b }) {
  const cards = (b.cards || []).filter((c) => c.label || c.value);
  if (!cards.length) return null;
  return (
    <div className={cn('grid gap-4', CARD_COLS[Math.min(4, cards.length)])}>
      {cards.map((c, i) => (
        <div key={i} className="rounded-2xl bg-white p-6 text-center shadow-card">
          {c.icon && <span className={cn('mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full text-xl', ICON_TONE[c.tone] || ICON_TONE.blue)} aria-hidden>{c.icon}</span>}
          {c.label && <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{c.label}</p>}
          {c.value && <p className="mt-1 text-lg font-semibold text-navy-900">{c.value}</p>}
          {c.sub && <p className="text-sm text-slate-500">{c.sub}</p>}
        </div>
      ))}
    </div>
  );
}

function Rules({ b }) {
  const items = (b.rules || []).filter((r) => r.text);
  if (!items.length && !b.rulesTitle) return null;
  return (
    <div className="rounded-2xl bg-white p-6 text-left shadow-card">
      {b.rulesTitle && <p className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-navy-900"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-100 text-base" aria-hidden>🛡</span>{b.rulesTitle}</p>}
      <ul className={cn('grid gap-x-10 gap-y-3', b.rulesCols === '2' && 'md:grid-cols-2')}>
        {items.map((r, i) => <li key={i} className="flex gap-3 text-sm text-slate-700"><i className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold-500" aria-hidden />{r.text}</li>)}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- generic block + container
export function Block({ b, embed }) {
  switch (b.kind) {
    case 'heading': { const H = ['h2', 'h3', 'h4'].includes(b.level) ? b.level : 'h2'; return b.heading ? <H className={cn('font-display font-bold text-navy-900', { h2: 'text-3xl', h3: 'text-2xl', h4: 'text-xl' }[H])}>{b.heading}</H> : null; }
    case 'text': return <RichText html={b.body} />;
    case 'image': {
      if (!b.image) return null;
      const img = <Img src={b.image} alt={b.alt || ''} className="w-full rounded-2xl object-cover" />;
      const href = b.link && safeUrl(b.link);
      return <figure>{href ? <a href={href}>{img}</a> : img}{b.caption && <figcaption className="mt-2 text-center text-sm text-slate-500">{b.caption}</figcaption>}</figure>;
    }
    case 'button': return b.buttonText && b.buttonLink ? <div><LinkButton href={b.buttonLink} variant={b.buttonStyle || 'primary'}>{b.buttonText}</LinkButton></div> : null;
    case 'table': return <TableBlock b={b} />;
    case 'alert': return <AlertBlock b={b} />;
    case 'infoCards': return <InfoCards b={b} />;
    case 'rules': return <Rules b={b} />;
    case 'section': return embed ? embed(b) : null;
    case 'html': return b.html ? <div className="prose-school max-w-none" dangerouslySetInnerHTML={{ __html: b.html }} /> : null;
    default: return null;
  }
}

function Screened({ b, embed }) {
  const cls = blockScreen(b);
  const el = <Block b={b} embed={embed} />;
  return cls.length ? <div className={cn(cls)}>{el}</div> : el;
}

export function ContainerSection({ content: c, style: st, embed }) {
  const rows = c.rows || [];
  const inner = (
    <div className="space-y-8">
      {rows.map((r, i) => {
        const n = columnCount(r.layout);
        return (
          <div key={i} className={cn('grid', rowGrid(r) || ['grid-cols-1', GRID[r.layout] || GRID['1']], GAP[r.gap] || GAP.md, VALIGN[r.valign] || VALIGN.start, hideClasses(r))}>
            {Array.from({ length: n }, (_, k) => (
              <div key={k} className={cn('min-w-0 space-y-5', reverseClass(r, k, n))}>{(r[`col${k + 1}`] || []).map((b, j) => <Screened key={j} b={b} embed={embed} />)}</div>
            ))}
          </div>
        );
      })}
    </div>
  );
  return (
    <>
      {(c.title || c.eyebrow || c.subtitle) && <SectionHeading eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} align={st.headAlign || st.align || 'left'} />}
      {!rows.length && <p className="text-sm text-slate-400">Empty container — add a row in the editor.</p>}
      {c.boxed ? <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-card sm:p-8">{inner}</div> : inner}
    </>
  );
}
