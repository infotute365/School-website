'use client';
// Three modern hero layouts (overlay + floating notice card · split slider + notice panel · photo hero + tabbed notice card).
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Img, LinkButton } from '@/components/ui.jsx';
import { cn } from '@/lib/utils.js';
import { heroFrameClasses } from '@/lib/screens.js';
import { resolveHeroLook } from '@/lib/theme.js';
import { splitFocus, withFocus, legacyFocus } from '@/lib/imageFocus.js';

// Slide heights per frame option (min-heights; the content can still make a slide taller).
export const FRAME_H = {
  split: { wide: 'min-h-[400px] lg:min-h-[460px]', standard: 'min-h-[460px] lg:min-h-[560px]', tall: 'min-h-[520px] lg:min-h-[680px]' },
  full: { wide: 'lg:min-h-[480px]', standard: 'lg:min-h-[580px]', tall: 'lg:min-h-[700px]' },
  slider: { wide: 'h-[380px] sm:h-[420px] md:h-[460px]', standard: 'h-[460px] sm:h-[520px] md:h-[600px]', tall: 'h-[500px] sm:h-[600px] md:h-[720px]' },
  contained: { wide: 'h-[340px] sm:h-[380px] lg:h-[420px]', standard: 'h-[380px] sm:h-[440px] lg:h-[520px]', tall: 'h-[440px] sm:h-[520px] lg:h-[640px]' },
};
const TONE = { blue: 'from-navy-900 to-navy-700', green: 'from-gold-500 to-gold-700' };

function useSlides(c, n) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!c.autoplay || n < 2 || paused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setI((x) => x + 1), Math.max(3, c.interval || 6) * 1000);
    return () => clearInterval(t);
  }, [c.autoplay, c.interval, n, paused]);
  const idx = i % n;
  return { idx, go: (k) => setI(((k % n) + n) % n), paused: setPaused };
}

/** Banner photo: always fills the slide, never dimmed. Focus + zoom come from the image URL (older banners: the legacy `focus` field). */
export function SlidePhoto({ src, focus, eager }) {
  if (!src) return <div className="h-full w-full bg-[radial-gradient(circle_at_75%_20%,rgb(var(--c-gold-500)/.35),transparent_50%),linear-gradient(135deg,rgb(var(--c-navy-900)),rgb(var(--c-navy-600)))]" />;
  const url = !splitFocus(src).focus && legacyFocus(focus) ? withFocus(src, legacyFocus(focus)) : src;
  return <Img src={url} alt="" className="h-full w-full object-cover" loading={eager ? 'eager' : 'lazy'} />;
}

function Bg({ slides, idx, dim, clear }) {
  return (
    <div className="absolute inset-0 bg-navy-950">
      {slides.map((s, k) => (
        <div key={s.id || k} className={cn('absolute inset-0 transition-opacity duration-700', k === idx ? 'opacity-100' : 'opacity-0')} aria-hidden>
          <SlidePhoto src={s.image} focus={s.focus} eager={k === 0} />
        </div>
      ))}
      {clear
        ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-navy-950/90 via-navy-950/45 to-transparent" aria-hidden />
        : <div className={cn('absolute inset-0', dim)} />}
    </div>
  );
}

function SlideText({ s, variant, idx, clear }) {
  const round = variant === 'tabs' ? 'rounded-full' : '';
  return (
    <div key={idx} className="animate-fadeUp text-left">
      {s.tag && <span className={cn('inline-block border border-white/50 bg-black/20 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] backdrop-blur-sm', variant === 'tabs' ? 'rounded-full' : variant === 'split' ? 'rounded-full text-gold-300' : 'rounded-lg')}>{s.tag}</span>}
      {s.title && <h2 className={cn('mt-4 text-balance font-display font-bold leading-[1.05]', clear ? 'text-3xl sm:text-4xl lg:text-5xl' : 'text-4xl sm:text-5xl lg:text-6xl')}>{s.title}</h2>}
      {s.subtitle && <p className="mt-3 font-display text-xl text-gold-300 sm:text-2xl">{s.subtitle}</p>}
      {(s.title || s.subtitle) && <div className={cn('h-1 w-16 rounded bg-gold-400', clear ? 'my-3' : 'my-4')} aria-hidden />}
      {s.body && <p className="max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">{s.body}</p>}
      {((s.buttonText && s.buttonLink) || (s.button2Text && s.button2Link)) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {s.buttonText && s.buttonLink && <LinkButton href={s.buttonLink} variant={variant === 'tabs' ? 'light' : 'gold'} className={cn(round, variant === 'tabs' && '!bg-white !text-navy-800')}>{s.buttonText} →</LinkButton>}
          {s.button2Text && s.button2Link && <LinkButton href={s.button2Link} variant={variant === 'tabs' ? 'light' : 'outline'} className={cn(round, variant !== 'tabs' && '!border-white/70 !bg-white !text-navy-800')}>{s.button2Text} →</LinkButton>}
        </div>
      )}
    </div>
  );
}

function Controls({ c, n, idx, go }) {
  if (n < 2 || (c.showArrows === false && c.showDots === false && c.showCounter === false)) return null;
  const arrow = 'flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/30 text-xl text-white backdrop-blur hover:bg-black/50';
  return (
    <div className="mt-7 flex items-center gap-3">
      {c.showArrows !== false && <button type="button" className={arrow} onClick={() => go(idx - 1)} aria-label="Previous slide">‹</button>}
      {c.showDots !== false && (
        <div className="flex items-center gap-2">
          {Array.from({ length: n }, (_, k) => <button key={k} type="button" onClick={() => go(k)} className={cn('h-2.5 rounded-full transition-all', k === idx ? 'w-8 bg-gold-400' : 'w-2.5 bg-white/60 hover:bg-white')} aria-label={`Go to slide ${k + 1}`} aria-current={k === idx} />)}
        </div>
      )}
      {c.showArrows !== false && <button type="button" className={arrow} onClick={() => go(idx + 1)} aria-label="Next slide">›</button>}
      {c.showCounter !== false && <span className="font-mono text-xs text-white/80">{String(idx + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>}
    </div>
  );
}

function NoticeList({ items }) {
  if (!items.length) return <div className="m-4 rounded-xl bg-slate-100 px-4 py-8 text-center"><p className="text-2xl" aria-hidden>🔔</p><p className="font-semibold text-navy-900">No notices published yet</p><p className="mt-1 text-sm text-slate-500">Official notices will appear here when the school publishes them.</p></div>;
  return (
    <ul className="divide-y divide-slate-100">
      {items.slice(0, 4).map((n) => {
        const d = new Date(n.publishDate);
        return (
          <li key={n.id}>
            <Link href={`/notices/${n.slug}`} className="flex items-start gap-3 px-4 py-3 text-left transition hover:bg-navy-50/60">
              <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm', n.important ? 'bg-red-100' : 'bg-navy-50')} aria-hidden>📄</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug text-navy-900">{n.pinned && '📌 '}{n.title}</span>
                {n.blurb && <span className="mt-0.5 line-clamp-2 block text-sm text-slate-500">{n.blurb}</span>}
                <span className="mt-1 block text-xs text-slate-400">📅 {d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}{n.category ? ` · ${n.category}` : ''}</span>
              </span>
              <span className="mt-1 text-navy-400" aria-hidden>›</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NoticeCard({ variant, tone, notices, schoolName }) {
  const circulars = notices.filter((n) => n.category === 'Circular');
  const board = notices.filter((n) => n.category !== 'Circular');
  const [tab, setTab] = useState('board');
  const hasTabs = variant === 'tabs' && circulars.length > 0;
  const shown = variant === 'tabs' ? (tab === 'circular' && hasTabs ? circulars : (hasTabs ? board : notices)) : notices;
  const fresh = notices.filter((n) => Date.now() - new Date(n.publishDate).getTime() < 14 * 864e5).length;
  const grad = TONE[tone] || TONE.blue;
  return (
    <aside className={cn('overflow-hidden rounded-2xl bg-white text-slate-800 shadow-lift', variant === 'split' && 'flex h-full flex-col')} aria-label="Notices">
      {variant === 'tabs' ? (
        <div className="flex gap-2 p-3">
          <button type="button" onClick={() => setTab('board')} className={cn('flex-1 rounded-full px-3 py-2.5 text-sm font-bold', tab === 'board' || !hasTabs ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600')}>🔔 Notice Board</button>
          {hasTabs && <button type="button" onClick={() => setTab('circular')} className={cn('flex-1 rounded-full px-3 py-2.5 text-sm font-bold', tab === 'circular' ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600')}>📄 Circulars</button>}
        </div>
      ) : (
        <div className={cn('flex items-center gap-3 bg-gradient-to-r px-4 py-4 text-white', grad)}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/20" aria-hidden>🔔</span>
          <span className="min-w-0 flex-1"><span className="block font-display text-lg font-bold leading-tight">{variant === 'split' ? 'School Notices' : 'Latest Notices'}</span>{variant === 'split' && <span className="block text-xs text-white/85">Important updates from the administration</span>}</span>
          <span className="shrink-0 rounded-full bg-white/25 px-3 py-1 text-xs font-bold">{variant === 'overlay' ? (fresh ? `${fresh} New` : `${notices.length}`) : `${notices.length} Notice${notices.length === 1 ? '' : 's'}`}</span>
        </div>
      )}
      <div className={cn(variant === 'split' && 'flex-1 overflow-y-auto')}><NoticeList items={shown} /></div>
      <Link href="/notices" className={cn('block px-4 py-3 text-center text-sm font-bold', variant === 'tabs' ? 'm-3 mt-1 rounded-full bg-navy-800 text-white hover:bg-navy-700' : 'text-navy-700 hover:bg-navy-50')}>View All Notices {variant === 'tabs' && '& Circulars '}→</Link>
      {variant === 'split' && <div className="bg-gold-100 px-4 py-2 text-center text-xs font-semibold text-gold-800">{schoolName}</div>}
    </aside>
  );
}

export default function HeroModern({ variant, content: c, data, settings }) {
  const banners = data.banners || [];
  const slides = banners.length ? banners : [{ id: 'fallback', title: settings.general.schoolName, subtitle: settings.general.tagline, image: '', buttonText: 'Admission Enquiry', buttonLink: '/admission-enquiry' }];
  const n = slides.length;
  const { idx, go, paused } = useSlides(c, n);
  const { look, frame } = resolveHeroLook(c, settings?.theme);
  const clear = look === 'clear';
  const showCard = c.withNotices !== false;
  const tone = c.noticeTone || (variant === 'split' ? 'green' : 'blue');
  const notices = data.notices || [];
  const text = (
    <div>
      <SlideText s={slides[idx]} variant={variant} idx={idx} clear={clear} />
      <Controls c={c} n={n} idx={idx} go={go} />
    </div>
  );
  const card = showCard && <NoticeCard variant={variant} tone={tone} notices={notices} schoolName={settings.general.schoolName} />;
  const wrapProps = { onMouseEnter: () => paused(true), onMouseLeave: () => paused(false), role: 'region', 'aria-roledescription': 'carousel', 'aria-label': 'Featured banners' };

  if (variant === 'split') {
    return (
      <div className="grid text-white lg:grid-cols-[minmax(0,1fr)_380px]" {...wrapProps}>
        <div className={cn('relative flex overflow-hidden', FRAME_H.split[frame], heroFrameClasses(c, false), clear ? 'items-end' : 'items-center')}>
          <Bg slides={slides} idx={idx} clear={clear} dim="bg-gradient-to-r from-navy-950/95 via-navy-900/80 to-navy-900/60" />
          {!clear && <span className="absolute left-6 top-6 h-14 w-14 border-l-2 border-t-2 border-white/30" aria-hidden />}
          {!clear && <span className="absolute bottom-6 right-6 h-14 w-14 border-b-2 border-r-2 border-white/30" aria-hidden />}
          <div className={cn('relative w-full px-6 sm:px-12 lg:px-14', clear ? 'pb-8 pt-40 lg:pt-56' : 'py-14')}>{text}</div>
        </div>
        {card && <div className="bg-slate-50 p-4 lg:p-5">{card}</div>}
      </div>
    );
  }
  const dim = variant === 'tabs' ? 'bg-gradient-to-r from-navy-950/80 via-navy-950/40 to-transparent' : 'bg-gradient-to-r from-navy-950/90 via-navy-900/60 to-navy-900/10';
  return (
    <div className="relative overflow-hidden text-white" {...wrapProps}>
      <Bg slides={slides} idx={idx} dim={dim} clear={clear} />
      <div className={cn('container-x relative grid gap-8', FRAME_H.full[frame], heroFrameClasses(c, false), clear ? 'items-end pb-8 pt-48 lg:pt-64' : 'items-center py-14', showCard && 'lg:grid-cols-[minmax(0,1fr)_400px]', variant === 'tabs' && (clear ? '!pb-14' : 'pb-20'))}>
        {text}
        {card}
      </div>
      {variant === 'tabs' && <div className="absolute inset-x-0 bottom-0 mx-auto h-8 w-[92%] max-w-6xl rounded-t-[2rem] bg-white" aria-hidden />}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" aria-hidden />
    </div>
  );
}
