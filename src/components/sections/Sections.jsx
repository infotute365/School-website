'use client';
// Renderers for every page-builder section type. Used by the public site and by the front-end editor.
import CalendarBoard from '@/components/site/CalendarBoard.jsx';
import HeroModern, { SlidePhoto, FRAME_H } from '@/components/sections/HeroModern.jsx';
import { resolveHeroLook } from '@/lib/theme.js';
import { daysLeft, closingSoon } from '@/lib/tenders.js';
import { vacancyDaysLeft, vacancyClosingSoon } from '@/lib/careers.js';
import { SECTION_TYPES } from '@/lib/sections.js';
import { sectionScreen, heroFrameClasses } from '@/lib/screens.js';
import { ContainerSection } from '@/components/sections/Blocks.jsx';
import AwardsBoard, { AwardStats } from '@/components/site/AwardsBoard.jsx';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Container, SectionHeading, LinkButton, Img, Avatar, RichText, Badge, DateBadge, TYPE_TONE, TYPE_LABEL } from '@/components/ui.jsx';
import { GalleryGrid } from '@/components/site/GalleryGrid.jsx';
import { cn, excerpt, stripHtml, fmtDate, safeUrl, videoEmbed, thumbOf } from '@/lib/utils.js';

// ------------------------------------------------------------------ wrapper & style helpers
function isDarkHex(hex = '#ffffff') {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum < 0.55;
}

export function styleInfo(style = {}) {
  const bg = style.bg || 'white';
  const dark = bg === 'navy' || (bg === 'custom' && isDarkHex(style.customBg));
  const cls = {
    white: 'bg-white', soft: 'bg-slate-50', navy: 'bg-navy-900', gold: 'bg-gold-300', custom: '',
  }[bg] ?? 'bg-white';
  return { dark, cls, inline: bg === 'custom' ? { backgroundColor: style.customBg || '#ffffff' } : undefined };
}

const PAD = { sm: 'py-8 md:py-10', md: 'py-14 md:py-20', lg: 'py-20 md:py-28' };
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

export function SectionWrap({ section, children, id, editing }) {
  const st = section.style || {};
  const { dark, cls, inline } = styleInfo(st);
  const gold = st.bg === 'gold';
  const sc = sectionScreen(st);
  return (
    <section id={id} style={inline} className={cn('relative', cls, sc.pad || PAD[st.paddingY] || PAD.md, sc.align || ALIGN[st.align] || 'text-left', !editing && sc.hide, sc.scale, dark ? 'text-white' : gold ? 'text-navy-950' : 'text-slate-800')}>
      <Container size={st.width === 'narrow' ? 'narrow' : st.width === 'wide' ? 'wide' : 'normal'} className={cn(sc.width)}>{children}</Container>
    </section>
  );
}

const head = (c, st, dark) => <SectionHeading eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} align={st.headAlign || st.align || 'left'} dark={dark} />;
const flexAlign = (a) => (a === 'center' ? 'justify-center' : a === 'right' ? 'justify-end' : 'justify-start');
const more = (href, text, dark) => <div className="mt-8 embed-more"><LinkButton href={href} variant={dark ? 'gold' : 'outline'}>{text} →</LinkButton></div>;

// ------------------------------------------------------------------ hero slider
const Wrap = ({ contained, children }) => (contained ? <div className="w-full px-6 sm:px-10">{children}</div> : <Container>{children}</Container>);

function NoticePanel({ data }) {
  const items = data.notices || [];
  return (
    <aside className="flex h-[380px] flex-col overflow-hidden rounded-2xl bg-white text-left shadow-lift sm:h-[440px] lg:h-[520px]" aria-labelledby="np-h">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 id="np-h" className="flex items-center gap-3 font-display text-xl font-bold text-navy-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-800 text-base text-white" aria-hidden>🔔</span>Notice Board
        </h2>
        <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-navy-800 px-2 text-xs font-bold text-white" aria-label={`${items.length} notices`}>{items.length}</span>
      </div>
      <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
        {!items.length && <li className="p-5 text-slate-500">No active notices right now.</li>}
        {items.map((n) => {
          const d = new Date(n.publishDate);
          return (
            <li key={n.id}>
              <Link href={`/notices/${n.slug}`} className={cn('flex items-start gap-3 px-4 py-3 transition hover:bg-navy-50/70', n.important && 'bg-red-50/50')}>
                <span className={cn('flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-center leading-none', n.important ? 'bg-gold-600 text-white' : 'bg-navy-50 text-navy-900 ring-1 ring-navy-100')}>
                  <span className="font-display text-xl font-bold">{d.toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'UTC' })}</span>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">{d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug text-navy-900">{n.pinned && '📌 '}{n.title}</span>
                  {n.blurb && <span className="mt-0.5 line-clamp-2 block text-sm text-slate-500">{n.blurb}</span>}
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone={n.important ? 'red' : 'navy'}>{n.important ? 'Important' : n.category}</Badge>
                    {n.attachment && <span className="text-xs font-semibold text-navy-700">📄 PDF</span>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href="/notices" className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-center text-sm font-semibold text-navy-800 hover:bg-navy-50">View all notices →</Link>
    </aside>
  );
}

function Hero(props) {
  const design = props.content.design || props.settings?.theme?.heroStyle || 'classic';
  if (['overlay', 'split', 'tabs'].includes(design)) return <HeroModern variant={design} {...props} />;
  if (!props.content.withNotices) return <Slider {...props} />;
  // Slider + Notice Board side by side on a blue band (as on the reference design)
  return (
    <div className="bg-navy-800 py-5 md:py-8">
      <Container size="wide">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Slider {...props} contained />
          <NoticePanel data={props.data} />
        </div>
      </Container>
    </div>
  );
}
function Slider({ content: c, data, settings, contained }) {
  const banners = data.banners || [];
  const slides = banners.length ? banners : [{ id: 'fallback', title: settings.general.schoolName, subtitle: settings.general.tagline, image: '', buttonText: 'Admission Enquiry', buttonLink: '/admission-enquiry' }];
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const idx = i % n;
  useEffect(() => {
    if (!c.autoplay || n < 2 || paused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setI((x) => x + 1), Math.max(3, c.interval || 6) * 1000);
    return () => clearInterval(t);
  }, [c.autoplay, c.interval, n, paused]);
  const { look, frame } = resolveHeroLook(c, settings?.theme);
  const clear = look === 'clear';
  const overlay = { dark: 'bg-gradient-to-r from-navy-950/85 via-navy-900/55 to-transparent', light: 'bg-gradient-to-r from-white/70 via-white/30 to-transparent', none: '' }[c.overlay] ?? '';
  return (
    <div className={cn('relative overflow-hidden bg-navy-900', contained && 'h-full rounded-2xl shadow-lift')} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} role="region" aria-roledescription="carousel" aria-label="Featured banners">
      <div className={cn('relative', FRAME_H[contained ? 'contained' : 'slider'][frame], heroFrameClasses(c, true))}>
        {slides.map((s, k) => (
          <div key={s.id || k} className={cn('absolute inset-0 transition-opacity duration-700', k === idx ? 'opacity-100' : 'pointer-events-none opacity-0')} aria-hidden={k !== idx}>
            <SlidePhoto src={s.image} focus={s.focus} eager={k === 0} />
            {clear
              ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-navy-950/90 via-navy-950/45 to-transparent" aria-hidden />
              : <div className={cn('absolute inset-0', overlay)} />}
            <div className={cn('absolute inset-0 flex', clear ? 'items-end pb-10' : 'items-center')}>
              <Wrap contained={contained}>
                <div className={cn('max-w-2xl', !clear && c.overlay === 'light' ? 'text-navy-900' : 'text-white')}>
                  {s.title && <h2 className={cn('text-balance font-bold leading-tight', clear ? 'text-2xl sm:text-3xl md:text-4xl' : contained ? 'text-3xl sm:text-4xl xl:text-5xl' : 'text-4xl sm:text-5xl md:text-6xl', k === idx && 'animate-fadeUp')}>{s.title}</h2>}
                  {s.subtitle && <p className={cn(clear ? 'mt-2 text-base sm:text-lg' : 'mt-4 text-lg sm:text-xl', !clear && c.overlay === 'light' ? 'text-navy-800' : 'text-white/85')}>{s.subtitle}</p>}
                  {s.buttonText && s.buttonLink && <div className={cn('flex flex-wrap gap-3', clear ? 'mt-4' : 'mt-7')}><LinkButton href={s.buttonLink} variant="gold" tabIndex={k === idx ? 0 : -1}>{s.buttonText}</LinkButton></div>}
                </div>
              </Wrap>
            </div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <>
          <button className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/30 px-3.5 py-2 text-2xl text-white backdrop-blur hover:bg-black/50" onClick={() => setI(idx - 1 + n)} aria-label="Previous slide">‹</button>
          <button className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/30 px-3.5 py-2 text-2xl text-white backdrop-blur hover:bg-black/50" onClick={() => setI(idx + 1)} aria-label="Next slide">›</button>
          <div className={cn('absolute z-10 flex gap-2', clear ? 'bottom-5 right-5 sm:right-8' : 'inset-x-0 bottom-4 justify-center')}>
            {slides.map((s, k) => <button key={s.id || k} onClick={() => setI(k)} className={cn('h-2.5 rounded-full transition-all', k === idx ? 'w-8 bg-gold-400' : 'w-2.5 bg-white/60 hover:bg-white')} aria-label={`Go to slide ${k + 1}`} aria-current={k === idx} />)}
          </div>
        </>
      )}
      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" aria-hidden />
    </div>
  );
}

// ------------------------------------------------------------------ content sections
function Welcome({ content: c, style: st }) {
  const left = c.imageSide === 'left';
  return (
    <div className={cn('grid items-center gap-10 lg:grid-cols-2 lg:gap-16', !c.image && 'lg:grid-cols-1')}>
      <div className={cn(left && c.image && 'lg:order-2')}>
        {head(c, st, false)}
        <RichText html={c.body} />
        {c.buttonText && c.buttonLink && <div className="mt-7"><LinkButton href={c.buttonLink}>{c.buttonText}</LinkButton></div>}
      </div>
      {c.image && (
        <div className={cn('relative', left && 'lg:order-1')}>
          <div className="absolute -inset-3 -z-10 translate-x-3 translate-y-3 rounded-3xl bg-gold-200/60" aria-hidden />
          <Img src={c.image} alt={c.imageAlt || ''} className="aspect-[4/3] w-full rounded-2xl object-cover shadow-lift" />
        </div>
      )}
    </div>
  );
}

function Messages({ content: c, style: st, data }) {
  const items = (Array.isArray(data.messages) ? data.messages : []).slice(0, c.limit || 6);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">Messages will appear here once they are published.</p>}
      <div className={cn('grid gap-6 text-left', items.length === 1 ? 'mx-auto max-w-2xl' : items.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
        {items.map((it) => (
          <article key={it.id} className="card card-hover flex h-full flex-col items-center p-6 text-center">
            <Avatar src={it.photo} name={it.name} rounded="rounded-full" className="h-28 w-28 shrink-0 shadow-card ring-2 ring-gold-400" />
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-gold-600">{it.designation}</p>
            <h3 className="mt-1 text-xl font-bold text-navy-900">{it.name}</h3>
            <p className="mt-3 flex-1 text-slate-600">{it.quote ? `“${it.quote}”` : excerpt(stripHtml(it.message), 200)}</p>
            <Link href={`/leadership/${it.slug}`} className="link mt-4 inline-block text-sm font-semibold">Read full message →</Link>
          </article>
        ))}
      </div>
    </>
  );
}

function Stats({ content: c, style: st }) {
  return (
    <>
      {head(c, st, true)}
      <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
        {(c.items || []).map((s, i) => (
          <li key={i} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
            {s.icon && <div className="mb-2 text-3xl" aria-hidden>{s.icon}</div>}
            <div className="font-display text-4xl font-bold text-gold-300 sm:text-5xl">{s.value}</div>
            <div className="mt-1 text-sm font-medium uppercase tracking-wider text-white/75">{s.label}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Tenders({ content: c, style: st, data }) {
  const items = (data.tenders || []).slice(0, c.limit || 4);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">No open tenders right now.</p>}
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-card">
        {items.map((t) => {
          const d = daysLeft(t);
          return (
            <li key={t.id}>
              <Link href={`/tenders/${t.slug}`} className="flex items-center gap-4 p-4 transition hover:bg-navy-50/60 sm:p-5">
                <DateBadge date={t.closingDate} tone={closingSoon(t) ? 'gold' : 'navy'} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <Badge tone="navy">{t.category}</Badge>
                    {t.tenderNo && <span className="font-mono text-xs text-slate-500">{t.tenderNo}</span>}
                    {t.hasCorrigendum && <Badge tone="orange">Corrigendum</Badge>}
                  </div>
                  <p className="font-semibold text-navy-900">{t.title}</p>
                  <p className={cn('text-xs', closingSoon(t) ? 'font-semibold text-amber-700' : 'text-slate-500')}>Closing {fmtDate(t.closingDate)}{d !== null && ` · ${d <= 0 ? 'closes today' : `${d} day${d === 1 ? '' : 's'} left`}`}</p>
                </div>
                <span aria-hidden className="text-gold-600">→</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {more('/tenders', 'View all tenders')}
    </>
  );
}

function Vacancies({ content: c, style: st, data }) {
  const items = (data.vacancies || []).slice(0, c.limit || 4);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">No vacancies right now. You can still send a <Link href="/careers/general-application" className="link">general application</Link>.</p>}
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-card">
        {items.map((v) => {
          const d = vacancyDaysLeft(v);
          return (
            <li key={v.id}>
              <Link href={`/careers/${v.slug}`} className="flex items-center gap-4 p-4 transition hover:bg-navy-50/60 sm:p-5">
                <DateBadge date={v.closingDate} tone={vacancyClosingSoon(v) ? 'gold' : 'navy'} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2"><Badge tone="navy">{v.department}</Badge><span className="text-xs text-slate-500">{v.jobType}{v.posts > 1 ? ` · ${v.posts} posts` : ''}</span></div>
                  <p className="font-semibold text-navy-900">{v.title}</p>
                  <p className={cn('text-xs', vacancyClosingSoon(v) ? 'font-semibold text-amber-700' : 'text-slate-500')}>Last date {fmtDate(v.closingDate)}{d !== null && ` · ${d <= 0 ? 'closes today' : `${d} day${d === 1 ? '' : 's'} left`}`}</p>
                </div>
                <span className="btn btn-primary btn-sm hidden sm:inline-flex">Apply</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {more('/careers', 'View all vacancies')}
    </>
  );
}

function Notices({ content: c, style: st, data }) {
  const items = (data.notices || []).slice(0, c.limit || 6);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">No active notices right now.</p>}
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-card">
        {items.map((n) => (
          <li key={n.id}>
            <Link href={`/notices/${n.slug}`} className={cn('flex items-center gap-4 p-4 transition hover:bg-navy-50/60 sm:p-5', n.important && 'bg-red-50/50')}>
              <DateBadge date={n.publishDate} tone={n.important ? 'gold' : 'navy'} />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  {n.pinned && <span title="Pinned" aria-label="Pinned">📌</span>}
                  {n.important && <Badge tone="red">Important</Badge>}
                  <Badge tone="navy">{n.category}</Badge>
                </div>
                <p className="font-semibold text-navy-900">{n.title}</p>
              </div>
              {n.attachment && <span className="hidden text-sm font-semibold text-navy-700 sm:inline" aria-label="Has PDF attachment">📄 PDF</span>}
              <span aria-hidden className="text-gold-600">→</span>
            </Link>
          </li>
        ))}
      </ul>
      {more('/notices', 'View all notices')}
    </>
  );
}

export function EventCard({ e }) {
  return (
    <Link href={`/events/${e.slug}`} className="card card-hover group flex h-full flex-col overflow-hidden text-left">
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-navy-700 to-navy-900">
        {e.banner && <Img src={e.banner} thumb alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
        <DateBadge date={e.date} tone="gold" className="absolute left-4 top-4 shadow-lg" />
        {e.past && <span className="absolute right-3 top-3"><Badge tone="slate">Past event</Badge></span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Badge tone="gold" className="self-start">{e.category}</Badge>
        <h3 className="mt-2 text-lg font-bold text-navy-900 group-hover:text-navy-600">{e.title}</h3>
        {(e.location || e.time) && <p className="mt-2 text-sm text-slate-500">{[e.time, e.location].filter(Boolean).join(' · ')}</p>}
      </div>
    </Link>
  );
}

function Events({ content: c, style: st, data }) {
  const items = (data.events || []).slice(0, c.limit || 3);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">No events scheduled yet.</p>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((e) => <EventCard key={e.id} e={e} />)}</div>
      {more('/events', 'All events')}
    </>
  );
}

function NewsEvents({ content: c, data }) {
  const news = (data.news || []).slice(0, c.newsLimit || 3);
  const events = (data.events || []).slice(0, c.eventLimit || 4);
  return (
    <div className="grid gap-6 text-left lg:grid-cols-5">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card lg:col-span-3" aria-labelledby="nw-h">
        <div className="flex items-center justify-between bg-navy-800 px-5 py-3 text-white">
          <h2 id="nw-h" className="font-display text-lg font-bold">📰 {c.newsTitle || 'Latest News'}</h2>
          <Link href="/news" className="text-sm font-semibold text-gold-300 hover:underline">All news →</Link>
        </div>
        {!news.length && <p className="p-5 text-slate-500">No news stories yet.</p>}
        <ul className="divide-y divide-slate-100">
          {news.map((n) => (
            <li key={n.id}>
              <Link href={`/news/${n.slug}`} className="group flex items-start gap-4 px-5 py-4 transition hover:bg-navy-50/70">
                <span className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-navy-100 to-gold-100 sm:h-24 sm:w-36">
                  {n.image && <Img src={n.image} thumb alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gold-600">{fmtDate(n.date)}</span>
                  <span className="mt-0.5 block font-bold leading-snug text-navy-900 group-hover:text-navy-600">{n.title}</span>
                  {n.summary && <span className="mt-1 line-clamp-2 block text-sm text-slate-600">{excerpt(n.summary, 140)}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card lg:col-span-2" aria-labelledby="ev-h">
        <div className="flex items-center justify-between bg-gold-600 px-5 py-3 text-white">
          <h2 id="ev-h" className="font-display text-lg font-bold">🗓️ {c.eventTitle || 'Upcoming Events'}</h2>
          <Link href="/events" className="text-sm font-semibold text-white hover:underline">All events →</Link>
        </div>
        {!events.length && <p className="p-5 text-slate-500">No upcoming events scheduled.</p>}
        <ul className="divide-y divide-slate-100">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/events/${e.slug}`} className="flex items-start gap-3 px-5 py-3 transition hover:bg-gold-50/70">
                <DateBadge date={e.date} tone="gold" className="!h-14 !w-14" />
                <div className="min-w-0 flex-1">
                  <Badge tone="gold">{e.category}</Badge>
                  <p className="mt-0.5 font-semibold leading-snug text-navy-900">{e.title}</p>
                  {(e.time || e.location) && <p className="text-sm text-slate-500">{[e.time, e.location].filter(Boolean).join(' · ')}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function QuickLinks({ content: c }) {
  const items = c.items || [];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((it, i) => (
        <li key={i}>
          <Link href={safeUrl(it.link)} className="group flex h-full flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-5 text-center shadow-card transition hover:-translate-y-1 hover:border-gold-400 hover:shadow-lift">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-2xl transition group-hover:bg-gold-100" aria-hidden>{it.icon}</span>
            <span className="text-sm font-semibold text-navy-900">{it.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function News({ content: c, style: st, data }) {
  const items = (data.news || []).slice(0, c.limit || 3);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">No news stories yet.</p>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((n) => (
          <Link key={n.id} href={`/news/${n.slug}`} className="card card-hover group flex h-full flex-col overflow-hidden text-left">
            <div className="aspect-[16/10] overflow-hidden bg-gradient-to-br from-gold-200 to-gold-400">
              {n.image && <Img src={n.image} thumb alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">{fmtDate(n.date)}</p>
              <h3 className="mt-1 text-lg font-bold text-navy-900 group-hover:text-navy-600">{n.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{excerpt(n.summary, 140)}</p>
            </div>
          </Link>
        ))}
      </div>
      {more('/news', 'More news')}
    </>
  );
}

function GalleryFeatured({ content: c, style: st, data }) {
  const items = (data.gallery || []).slice(0, c.limit || 8);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">Photos will appear here soon.</p>}
      <GalleryGrid items={items} columns={4} />
      {more('/gallery', 'Open full gallery')}
    </>
  );
}

function Toppers({ content: c, style: st, data }) {
  const items = (data.toppers || []).slice(0, c.limit || 4);
  return (
    <>
      {head(c, st, true)}
      {!items.length && <p className="text-white/70">Topper details will be published here.</p>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((t) => (
          <article key={t.id} className="rounded-2xl bg-white p-5 text-center text-navy-900 shadow-lift transition hover:-translate-y-1">
            <div className="relative mx-auto h-28 w-28">
              <Avatar src={t.photo} name={t.name} rounded="rounded-full" className="h-28 w-28 ring-4 ring-gold-300" />
              {t.rank && <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-gold-400 text-sm font-extrabold text-navy-950 shadow">#{t.rank}</span>}
            </div>
            <h3 className="mt-4 text-lg font-bold">{t.name}</h3>
            <p className="text-sm text-slate-500">{t.className} · {t.academicYear}</p>
            {t.percentage && <p className="mt-2 font-display text-3xl font-bold text-gold-600">{t.percentage}</p>}
            {t.exam && <p className="text-xs uppercase tracking-wider text-slate-400">{t.exam}</p>}
          </article>
        ))}
      </div>
      {more('/toppers', 'All toppers', true)}
    </>
  );
}

function Teachers({ content: c, style: st, data }) {
  const items = (data.teachers || []).slice(0, c.limit || 4);
  return (
    <>
      {head(c, st, false)}
      {!items.length && <p className="text-slate-500">Teacher profiles will appear here.</p>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((t) => (
          <Link key={t.id} href={`/teachers/${t.slug}`} className="card card-hover group overflow-hidden text-center">
            <Avatar src={t.photo} name={t.name} rounded="rounded-none" className="aspect-[4/5] w-full text-6xl" />
            <div className="p-4">
              <h3 className="font-bold text-navy-900 group-hover:text-navy-600">{t.name}</h3>
              <p className="text-sm text-slate-500">{t.designation}</p>
              {t.subject && <Badge tone="gold" className="mt-2">{t.subject}</Badge>}
            </div>
          </Link>
        ))}
      </div>
      {more('/teachers', 'All teachers')}
    </>
  );
}

function Calendar({ content: c, style: st, data }) {
  return (
    <>
      {head(c, st, false)}
      <CalendarBoard feed={data.calendar} limit={c.limit || 6} moreHref="/academic-calendar" />
    </>
  );
}

function Awards({ content: c, style: st, data }) {
  const d = data.awards || { items: [], stats: null };
  return (
    <>
      {head(c, st, false)}
      {c.showStats !== false && d.stats?.total > 0 && <AwardStats stats={d.stats} />}
      {!d.items.length ? <p className="text-slate-500">Awards and achievements will be published soon.</p> : <AwardsBoard items={d.items} variant="home" limit={c.limit || 6} />}
      {more('/achievements', 'All awards & achievements')}
    </>
  );
}

function Facebook({ content: c, style: st, settings }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let off = false;
    fetch('/api/public/facebook').then((r) => r.json()).then((j) => !off && setState({ loading: false, ...j })).catch(() => !off && setState({ loading: false, status: 'unreachable', posts: [] }));
    return () => { off = true; };
  }, []);
  const pageUrl = state.pageUrl || settings.social.facebook;
  const link = pageUrl && /^https:\/\/(www\.)?facebook\.com\//i.test(pageUrl) ? pageUrl : '';
  const posts = state.posts || [];
  return (
    <>
      {head(c, st, false)}
      {state.loading && <div className="grid gap-5 md:grid-cols-3" aria-busy="true">{[0, 1, 2].map((k) => <div key={k} className="h-64 animate-pulse rounded-2xl bg-slate-100" />)}</div>}
      {!state.loading && posts.length > 0 && (
        <div className="grid gap-5 text-left sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <a key={p.id} href={safeUrl(p.url || link)} target="_blank" rel="noopener noreferrer" className="card card-hover flex flex-col overflow-hidden">
              {p.image && <Img src={p.image} alt="" className="aspect-[16/10] w-full object-cover" />}
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold text-sky-700">f · {fmtDate(p.date)}</p>
                <p className="mt-2 line-clamp-5 whitespace-pre-line text-sm text-slate-700">{p.text || 'View this post on Facebook'}</p>
                <span className="mt-auto pt-3 text-sm font-semibold text-navy-700">Read on Facebook →</span>
              </div>
            </a>
          ))}
        </div>
      )}
      {!state.loading && posts.length === 0 && state.enabled !== false && link && (
        // API unavailable / not configured / token expired → official Page plugin (approved embed method)
        <div className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          <iframe title="Facebook page" loading="lazy" className="h-[560px] w-full" style={{ border: 0 }}
            src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(link)}&tabs=timeline&width=500&height=560&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`}
            allow="encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      )}
      {!state.loading && posts.length === 0 && (state.enabled === false || !link) && <p className="text-slate-500">Follow our latest updates on social media.</p>}
      {link && <div className="mt-8"><LinkButton href={link} variant="outline">View on Facebook →</LinkButton></div>}
    </>
  );
}

function AdmissionCta({ content: c, style: st }) {
  return (
    <div className="mx-auto max-w-3xl">
      {head(c, { ...st, align: 'center' }, false)}
      <div className="flex flex-wrap justify-center gap-3">
        {c.primaryText && <LinkButton href={c.primaryLink} variant="primary">{c.primaryText}</LinkButton>}
        {c.secondaryText && <LinkButton href={c.secondaryLink} variant="outline">{c.secondaryText}</LinkButton>}
      </div>
    </div>
  );
}

function mapSrc(u = '') {
  return /^https:\/\/(www\.google\.com\/maps\/embed|maps\.google\.com\/maps)/i.test(u) ? u : '';
}

export function ContactBlocks({ settings }) {
  const k = settings.contact;
  const rows = [
    k.address && ['📍', 'Address', <span key="a" className="whitespace-pre-line">{k.address}</span>],
    (k.phone || k.phone2) && ['📞', 'Phone', [k.phone, k.phone2].filter(Boolean).map((p) => <a key={p} className="block hover:text-navy-600" href={`tel:${p.replace(/\s/g, '')}`}>{p}</a>)],
    k.email && ['✉️', 'Email', <a key="e" className="break-all hover:text-navy-600" href={`mailto:${k.email}`}>{k.email}</a>],
    k.officeHours && ['🕘', 'Office hours', k.officeHours],
  ].filter(Boolean);
  return (
    <ul className="space-y-4 text-left">
      {rows.map(([icon, label, val]) => (
        <li key={label} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-2xl" aria-hidden>{icon}</span>
          <div><p className="text-xs font-bold uppercase tracking-wider text-gold-600">{label}</p><div className="mt-0.5 text-slate-700">{val}</div></div>
        </li>
      ))}
      {k.whatsapp && <li><LinkButton href={`https://wa.me/${k.whatsapp.replace(/\D/g, '')}`} variant="gold">Chat on WhatsApp</LinkButton></li>}
    </ul>
  );
}

export function MapEmbed({ settings, className }) {
  const src = mapSrc(settings.contact.mapEmbed);
  if (!src) return null;
  return <iframe title="School location on Google Maps" src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className={cn('h-80 w-full rounded-2xl border-0 shadow-card md:h-full md:min-h-[360px]', className)} allowFullScreen />;
}

function ContactMap({ content: c, style: st, settings }) {
  const hasMap = !!mapSrc(settings.contact.mapEmbed);
  return (
    <>
      {head(c, st, false)}
      <div className={cn('grid gap-8', hasMap && 'lg:grid-cols-2')}>
        <ContactBlocks settings={settings} />
        <MapEmbed settings={settings} />
      </div>
      {settings.contact.mapLink && <div className="mt-6"><LinkButton href={settings.contact.mapLink} variant="outline">Get directions →</LinkButton></div>}
    </>
  );
}

// ------------------------------------------------------------------ generic blocks
const Heading = ({ content: c, style: st }) => head(c, st, styleInfo(st).dark);

function RichTextSection({ content: c, style: st }) {
  const dark = styleInfo(st).dark;
  return <>{head(c, st, dark)}<RichText html={c.body} dark={dark} className={cn(st.align === 'center' && 'mx-auto')} /></>;
}

function ImageText({ content: c, style: st }) {
  const dark = styleInfo(st).dark;
  const left = c.imageSide === 'left';
  return (
    <div className={cn('grid items-center gap-10 lg:gap-14', c.image && 'lg:grid-cols-2')}>
      <div className={cn(left && c.image && 'lg:order-2')}>
        {head(c, st, dark)}
        <RichText html={c.body} dark={dark} />
        {c.buttonText && c.buttonLink && <div className={cn('mt-6 flex', flexAlign(st.align))}><LinkButton href={c.buttonLink} variant={dark ? 'gold' : 'primary'}>{c.buttonText}</LinkButton></div>}
      </div>
      {c.image && <Img src={c.image} alt={c.imageAlt || ''} className={cn('aspect-[4/3] w-full rounded-2xl object-cover shadow-lift', left && 'lg:order-1')} />}
    </div>
  );
}

function Cards({ content: c, style: st }) {
  const dark = styleInfo(st).dark;
  const cols = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }[c.columns] || 'md:grid-cols-3';
  return (
    <>
      {head(c, st, dark)}
      <div className={cn('grid gap-5 text-left', cols)}>
        {(c.items || []).map((it, i) => {
          const body = (
            <>
              {it.image && <Img src={it.image} thumb alt="" className="mb-4 aspect-[16/10] w-full rounded-xl object-cover" />}
              {it.icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gold-100 text-2xl" aria-hidden>{it.icon}</div>}
              {it.title && <h3 className="text-lg font-bold text-navy-900">{it.title}</h3>}
              {it.text && <p className="mt-2 whitespace-pre-line text-slate-600">{it.text}</p>}
            </>
          );
          const cls = 'card block h-full p-6 text-slate-700';
          return it.link
            ? <Link key={i} href={safeUrl(it.link)} className={cn(cls, 'card-hover')}>{body}</Link>
            : <div key={i} className={cls}>{body}</div>;
        })}
      </div>
    </>
  );
}

function Banner({ content: c, style: st }) {
  const h = { sm: 'min-h-[200px]', md: 'min-h-[320px]', lg: 'min-h-[460px]' }[c.height] || 'min-h-[320px]';
  return (
    <div className={cn('relative flex items-center overflow-hidden rounded-2xl', h)}>
      {c.image ? <Img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-gradient-to-br from-navy-700 to-navy-900" />}
      <div className="absolute inset-0 bg-navy-950/55" />
      <div className={cn('relative w-full p-8 text-white md:p-14', ALIGN[st.align])}>
        {head(c, st, true)}
        {c.buttonText && c.buttonLink && <div className={cn('flex', flexAlign(st.align))}><LinkButton href={c.buttonLink} variant="gold">{c.buttonText}</LinkButton></div>}
      </div>
    </div>
  );
}

function ImageGallerySection({ content: c, style: st }) {
  const items = (c.images || []).map((url) => ({ url }));
  return <>{head(c, st, styleInfo(st).dark)}{items.length ? <GalleryGrid items={items} columns={Number(c.columns) || 3} /> : <p className="text-slate-500">Add images to this gallery.</p>}</>;
}

function Buttons({ content: c, style: st }) {
  return (
    <div className={cn('flex flex-wrap gap-3', flexAlign(st.align))}>
      {(c.items || []).map((b, i) => <LinkButton key={i} href={b.link} variant={b.variant === 'gold' ? 'gold' : b.variant === 'outline' ? 'outline' : 'primary'}>{b.text}</LinkButton>)}
    </div>
  );
}

function Video({ content: c, style: st }) {
  const embed = videoEmbed(c.url);
  return (
    <>
      {head(c, st, styleInfo(st).dark)}
      {embed
        ? <div className="mx-auto aspect-video max-w-4xl overflow-hidden rounded-2xl shadow-lift"><iframe src={embed} title={c.title || 'Video'} className="h-full w-full" loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
        : <p className="text-slate-500">Paste a YouTube or Vimeo link to show the video.</p>}
    </>
  );
}

// ---- home sections placed inside a container column (block kind "section")
function CompactList({ items, empty, moreHref, moreText }) {
  if (!items.length) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-card">
        {items.map((i) => (
          <li key={i.key}>
            <Link href={i.href} className="flex items-center gap-3 p-3 transition hover:bg-navy-50/60">
              {i.date ? <DateBadge date={i.date} tone="navy" /> : <Avatar src={i.photo} name={i.title} className="h-11 w-11 shrink-0 text-lg" />}
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-navy-900">{i.title}</span>{i.sub && <span className="block truncate text-xs text-slate-500">{i.sub}</span>}</span>
            </Link>
          </li>
        ))}
      </ul>
      {more(moreHref, moreText)}
    </>
  );
}

const COMPACT = {
  events: (d, n) => <CompactList items={(d.events || []).slice(0, n).map((e) => ({ key: e.id, href: `/events/${e.slug}`, date: e.date, title: e.title, sub: [e.time, e.location].filter(Boolean).join(' · ') }))} empty="No events scheduled yet." moreHref="/events" moreText="All events" />,
  news: (d, n) => <CompactList items={(d.news || []).slice(0, n).map((x) => ({ key: x.id, href: `/news/${x.slug}`, date: x.date, title: x.title, sub: excerpt(x.summary, 70) }))} empty="No news stories yet." moreHref="/news" moreText="More news" />,
  teachers: (d, n) => <CompactList items={(d.teachers || []).slice(0, n).map((t) => ({ key: t.id, href: `/teachers/${t.slug}`, photo: t.photo, title: t.name, sub: [t.designation, t.subject].filter(Boolean).join(' · ') }))} empty="Teacher profiles will appear here." moreHref="/teachers" moreText="All teachers" />,
};

function renderEmbed(b, data, settings) {
  const type = b.sectionType;
  const def = SECTION_TYPES[type];
  const Comp = SECTION_COMPONENTS[type];
  if (!def || !Comp) return null;
  const limit = Number(b.sectionLimit) > 0 ? Number(b.sectionLimit) : def.defaults.limit;
  const heading = b.sectionTitle || def.defaults.title;
  const content = { ...def.defaults, eyebrow: '', subtitle: '', title: heading, ...(limit ? { limit } : {}) };
  const body = b.sectionLayout !== 'full' && COMPACT[type]
    ? <>{heading && <SectionHeading title={heading} align="left" />}{COMPACT[type](data || {}, limit || 4)}</>
    : <Comp content={content} style={{ align: 'left' }} data={data || {}} settings={settings} />;
  return <div className={cn('min-w-0 text-left', b.sectionHideMore && 'hide-more')}>{body}</div>;
}

const ContainerWithSections = (p) => <ContainerSection {...p} embed={(b) => renderEmbed(b, p.data, p.settings)} />;

const Spacer = ({ content: c }) => <div className={{ sm: 'h-4', md: 'h-12', lg: 'h-24' }[c.size] || 'h-12'} aria-hidden />;

export const SECTION_COMPONENTS = {
  hero: Hero, newsEvents: NewsEvents, noticesEvents: NewsEvents, quickLinks: QuickLinks, welcome: Welcome, messages: Messages, stats: Stats, notices: Notices, tenders: Tenders, vacancies: Vacancies, events: Events, news: News,
  galleryFeatured: GalleryFeatured, toppers: Toppers, teachers: Teachers, calendar: Calendar, awards: Awards, facebook: Facebook,
  admissionCta: AdmissionCta, contactMap: ContactMap,
  heading: Heading, richText: RichTextSection, imageText: ImageText, cards: Cards, banner: Banner,
  imageGallery: ImageGallerySection, container: ContainerWithSections, buttons: Buttons, video: Video, spacer: Spacer,
};

// Hero is full-bleed, so it skips the padded container.
export function RenderSection({ section, data, settings, editing }) {
  const Comp = SECTION_COMPONENTS[section.type];
  if (!Comp) return null;
  const st = section.style || {};
  const sc = sectionScreen(st);
  const props = { content: section.content || {}, style: sc.headAlign ? { ...st, headAlign: sc.headAlign } : st, data: data || {}, settings };
  const hiddenOn = ['Desktop', 'Tablet', 'Mobile'].filter((d) => st[`hide${d}`]);
  // In the editor hidden sections stay visible (so they can be selected) and carry a label instead.
  const tag = editing && hiddenOn.length ? <p data-edit-ui className="bg-amber-100 px-3 py-1 text-center text-xs font-bold text-amber-900">Hidden on {hiddenOn.join(', ').toLowerCase()}{hiddenOn.length === 3 ? ' (visitors will not see this section at all)' : ''}</p> : null;
  if (section.type === 'hero') return <>{tag}{!editing && sc.hide.length ? <div className={cn(sc.hide)}><Comp {...props} /></div> : <Comp {...props} />}</>;
  return <>{tag}<SectionWrap section={section} id={section.id} editing={editing}><Comp {...props} /></SectionWrap></>;
}

export { thumbOf };
