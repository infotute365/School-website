// Presentational building blocks shared by server and client components (no hooks).
import Link from 'next/link';
import { cn, initials, thumbOf, safeUrl } from '@/lib/utils.js';

import { splitFocus, frameInfo } from '@/lib/imageFocus.js';
export function Container({ children, className, size = 'normal' }) {
  const w = { narrow: 'max-w-3xl', normal: 'max-w-6xl', wide: 'max-w-7xl' }[size] || 'max-w-6xl';
  return <div className={cn('mx-auto w-full px-4 sm:px-6 lg:px-8', w, className)}>{children}</div>;
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'left', dark = false, className }) {
  if (!eyebrow && !title && !subtitle) return null;
  // align: 'left' | 'center' | 'right', or a ready-made responsive class string (per-device alignment)
  const a = ({ left: 'text-left', center: 'mx-auto text-center', right: 'ml-auto text-right' })[align] || (String(align).includes(' ') || String(align).includes(':') ? align : 'text-left');
  return (
    <div className={cn('mb-8 max-w-3xl md:mb-10', a, className)}>
      {eyebrow && (
        <p className={cn('mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]', dark ? 'text-gold-300' : 'text-gold-600')}>
          <span className={cn('h-px w-6', dark ? 'bg-gold-300' : 'bg-gold-500')} />
          {eyebrow}
        </p>
      )}
      {title && <h2 className={cn('text-balance text-3xl font-bold leading-tight sm:text-4xl', dark ? 'text-white' : 'text-navy-900')}>{title}</h2>}
      {subtitle && <p className={cn('mt-3 text-lg leading-relaxed', dark ? 'text-white/75' : 'text-slate-600')}>{subtitle}</p>}
    </div>
  );
}

export function LinkButton({ href, children, variant = 'primary', className, ...rest }) {
  const v = { primary: 'btn-primary', gold: 'btn-gold', outline: 'btn-outline', light: 'btn-outline-light' }[variant] || 'btn-primary';
  const h = safeUrl(href || '#');
  const external = /^https?:/i.test(h);
  if (external) return <a href={h} className={cn('btn', v, className)} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  if (/^(mailto:|tel:)/i.test(h)) return <a href={h} className={cn('btn', v, className)} {...rest}>{children}</a>;
  return <Link href={h} className={cn('btn', v, className)} {...rest}>{children}</Link>;
}

/**
 * Image that honours an editor-chosen focus point, zoom and frame (stored in the URL as #f=x,y,zoom[,frame[,all]]).
 * Without a focus it renders exactly as a plain <img>. A chosen frame (shape/ratio) is applied on the image's own
 * page (`own`) or everywhere when the editor ticked "force"; fixed-shape cards otherwise keep their layout and
 * only use the focus and zoom. Zoomed images get a clipping wrapper that takes over the sizing classes.
 */
export function Img({ src, alt = '', className, thumb = false, style, own = false, ...rest }) {
  if (!src) return null;
  const { src: file, focus } = splitFocus(src);
  const url = thumb ? thumbOf(file) : file;
  if (!focus) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={alt} loading="lazy" decoding="async" className={className} style={style} {...rest} />;
  }
  const pos = `${focus.x}% ${focus.y}%`;
  const fr = (own || focus.force) ? frameInfo(focus.frame) : null;
  const frameStyle = fr ? { aspectRatio: fr.ratio, height: 'auto', ...(fr.round ? { borderRadius: '9999px' } : null) } : null;
  if (focus.zoom <= 100) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={alt} loading="lazy" decoding="async" className={cn(className, fr && 'object-cover')} style={{ ...style, ...frameStyle, objectPosition: pos }} {...rest} />;
  }
  return (
    <span className={cn('block overflow-hidden', className)} style={{ ...style, ...frameStyle }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} loading="lazy" decoding="async" className="block h-full w-full object-cover" style={{ objectPosition: pos, transform: `scale(${focus.zoom / 100})`, transformOrigin: pos }} {...rest} />
    </span>
  );
}


export function Avatar({ src, name, className, rounded = 'rounded-2xl', own = false }) {
  if (src) return <Img src={src} alt={name || ''} thumb own={own} className={cn('object-cover', rounded, className)} />;
  return (
    <div className={cn('flex items-center justify-center bg-gradient-to-br from-navy-700 to-navy-900 font-display text-3xl font-bold text-gold-300', rounded, className)} aria-label={name} role="img">
      {initials(name) || '•'}
    </div>
  );
}

export function RichText({ html, className, dark }) {
  if (!html) return null;
  return <div className={cn('prose-school', dark && 'prose-dark', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Badge({ children, tone = 'slate', className }) {
  const t = {
    slate: 'bg-slate-100 text-slate-700', navy: 'bg-navy-100 text-navy-800', gold: 'bg-gold-100 text-gold-800',
    red: 'bg-red-100 text-red-700', green: 'bg-emerald-100 text-emerald-700', blue: 'bg-sky-100 text-sky-700', purple: 'bg-violet-100 text-violet-700', orange: 'bg-orange-100 text-orange-700',
  }[tone] || 'bg-slate-100 text-slate-700';
  return <span className={cn('badge', t, className)}>{children}</span>;
}

export function EmptyState({ title = 'Nothing to show yet', text, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
      <p className="font-display text-xl font-semibold text-navy-800">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-md text-slate-500">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function DateBadge({ date, className, tone = 'navy' }) {
  if (!date) return null;
  const d = new Date(date);
  const day = d.toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'UTC' });
  const mon = d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' });
  return (
    <div className={cn('flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl text-center leading-none', tone === 'gold' ? 'bg-gold-400 text-navy-950' : 'bg-navy-800 text-white', className)}>
      <span className="font-display text-2xl font-bold">{day}</span>
      <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider opacity-80">{mon}</span>
    </div>
  );
}

export function Pagination({ page, pages, basePath, params = {} }) {
  if (pages <= 1) return null;
  const href = (p) => {
    const sp = new URLSearchParams({ ...params, page: String(p) });
    for (const [k, v] of [...sp]) if (!v) sp.delete(k);
    return `${basePath}?${sp.toString()}`;
  };
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
  const out = [];
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push('…' + n); out.push(n); });
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 && <Link className="btn btn-outline btn-sm" href={href(page - 1)}>← Prev</Link>}
      {out.map((n) => (typeof n === 'string'
        ? <span key={n} className="px-1 text-slate-400">…</span>
        : <Link key={n} href={href(n)} aria-current={n === page ? 'page' : undefined} className={cn('btn btn-sm min-w-9', n === page ? 'btn-primary' : 'btn-outline')}>{n}</Link>))}
      {page < pages && <Link className="btn btn-outline btn-sm" href={href(page + 1)}>Next →</Link>}
    </nav>
  );
}

// Banner at the top of inner pages
export function PageHero({ title, subtitle, eyebrow, crumbs = [] }) {
  return (
    <header className="relative overflow-hidden bg-navy-900 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgb(var(--c-gold-500)/.25),transparent_55%)]" aria-hidden />
      <div className="absolute -bottom-px left-0 right-0 h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" aria-hidden />
      <Container className="relative py-12 md:py-16">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-white/60">
          <Link href="/" className="hover:text-gold-300">Home</Link>
          {crumbs.map((c) => (
            <span key={c.label}> <span aria-hidden>/</span> {c.href ? <Link href={c.href} className="hover:text-gold-300">{c.label}</Link> : <span className="text-white/90">{c.label}</span>}</span>
          ))}
        </nav>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-gold-300">{eyebrow}</p>}
        <h1 className="text-balance text-3xl font-bold sm:text-4xl md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-lg text-white/75">{subtitle}</p>}
      </Container>
    </header>
  );
}

export const TYPE_TONE = { holiday: 'red', exam: 'orange', ptm: 'purple', activity: 'blue', other: 'slate' };
export const TYPE_LABEL = { holiday: 'Holiday', exam: 'Examination', ptm: 'Parent-Teacher Meeting', activity: 'School activity', other: 'Other' };
