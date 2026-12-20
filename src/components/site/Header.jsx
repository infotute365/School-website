'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Img } from '@/components/ui.jsx';
import { EditSettings } from '@/components/editor/RecordButtons.jsx';
import { cn, initials, safeUrl } from '@/lib/utils.js';
import { resolveHeader } from '@/lib/theme.js';

// Desktop links sit on the blue menu bar (white text); mobile links sit on a white panel.
function NavLink({ item, pathname, mobile, light, onNavigate }) {
  const active = (h) => h && (h === '/' ? pathname === '/' : pathname === h || pathname.startsWith(h + '/'));
  const kids = item.children || [];
  const isActive = active(item.href) || kids.some((k) => active(k.href));
  const [open, setOpen] = useState(false);
  const base = 'block rounded-lg px-3 py-2.5 text-sm font-semibold transition';
  const tone = mobile ? 'text-navy-900 hover:bg-navy-50' : light ? cn('text-navy-900 hover:bg-navy-50', isActive && 'bg-navy-50 text-gold-700') : cn('text-white/90 hover:bg-white/10 hover:text-white', isActive && 'bg-white/15 text-white');
  if (!kids.length) {
    return <Link href={safeUrl(item.href)} onClick={onNavigate} className={cn(base, tone, mobile && isActive && 'text-gold-700')} aria-current={isActive ? 'page' : undefined}>{item.label}</Link>;
  }
  return (
    <div className={cn(!mobile && 'group relative')}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={cn(base, tone, 'flex w-full items-center gap-1', mobile && 'justify-between')}>
        {item.label}<span aria-hidden className="text-xs">▾</span>
      </button>
      <div className={cn(mobile ? (open ? 'block pl-4' : 'hidden') : 'invisible absolute left-0 top-full z-50 min-w-56 translate-y-1 rounded-xl border border-slate-200 bg-white p-2 opacity-0 shadow-lift transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100')}>
        {item.href && <Link href={safeUrl(item.href)} onClick={onNavigate} className="block rounded-lg px-3 py-2 text-sm text-navy-900 hover:bg-gold-50">{item.label} (overview)</Link>}
        {kids.map((k) => <Link key={k.href + k.label} href={safeUrl(k.href)} onClick={onNavigate} className={cn('block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-gold-50 hover:text-navy-900', active(k.href) && 'font-semibold text-gold-700')}>{k.label}</Link>)}
      </div>
    </div>
  );
}

export default function Header({ settings }) {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const { general: g, contact: c, social: s } = settings;
  const h = resolveHeader(settings.theme);
  useEffect(() => setOpen(false), [pathname]);
  const items = settings.nav.items || [];
  const socials = [['Facebook', s.facebook, 'f'], ['Instagram', s.instagram, 'ig'], ['YouTube', s.youtube, '▶'], ['X', s.twitter, '𝕏'], ['LinkedIn', s.linkedin, 'in']].filter((x) => x[1]);
  // "The Scholar School, Guwahati" → the part after the last comma is shown in green.
  const cut = g.schoolName.lastIndexOf(',');
  const nameA = cut > 0 ? g.schoolName.slice(0, cut + 1) : g.schoolName;
  const nameB = cut > 0 ? g.schoolName.slice(cut + 1) : '';
  const stick = h.sticky ? 'sticky top-0 z-50' : 'relative z-50';

  const Logo = ({ size }) => (g.logo
    ? <Img src={g.logo} alt="" className={cn('shrink-0 object-contain', size)} loading="eager" />
    : <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-navy-800 font-display font-bold text-gold-300 ring-2 ring-gold-400', size)}>{initials(g.shortName || g.schoolName)}</span>);

  const socialIcons = socials.map(([n, u, i]) => <a key={n} href={safeUrl(u)} target="_blank" rel="noopener noreferrer" aria-label={n} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold hover:bg-gold-500 hover:text-white">{i}</a>);

  const topBar = h.topBar && (
    <div className="hidden bg-navy-950 text-xs text-white/85 md:block">
      <div className={cn('container-x flex items-center gap-6 py-2', h.style === 'compact' ? 'justify-end' : 'justify-between')}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          {c.phone && <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="hover:text-gold-300">📞 {c.phone}</a>}
          {c.email && <a href={`mailto:${c.email}`} className="hover:text-gold-300">✉️ {c.email}</a>}
          {h.style !== 'compact' && c.officeHours && <span>🕘 {c.officeHours}</span>}
          {h.style === 'classic' && c.address && <span className="max-w-md truncate">📍 {c.address.replace(/\n/g, ', ')}</span>}
        </div>
        <div className="flex items-center gap-2">{socialIcons}<EditSettings group="contact" label="Contact" /></div>
      </div>
    </div>
  );

  const menuBtn = (cls) => <button type="button" className={cls} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Menu">{open ? 'Close ✕' : 'Menu ☰'}</button>;
  const ctaBtn = (cls) => h.cta && h.ctaText && <Link href={safeUrl(h.ctaLink)} className={cls}>{h.ctaText}</Link>;
  const searchBtn = (cls) => h.search && <Link href="/search" className={cls} aria-label="Search the website">🔍</Link>;

  const mobilePanel = open && (
    <nav id="mobile-nav" className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-3 lg:hidden" aria-label="Mobile">
      {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} mobile onNavigate={() => setOpen(false)} />)}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {h.cta && h.ctaText && <Link href={safeUrl(h.ctaLink)} className="btn btn-gold">{h.ctaText}</Link>}
        <Link href="/contact" className="btn btn-outline">Contact Us</Link>
      </div>
    </nav>
  );

  const admissionBanner = g.admissionOpen && g.admissionNotice && (
    <div className="bg-gold-500 px-4 py-1.5 text-center text-sm font-semibold text-white">
      {g.admissionNotice} <Link href="/admission-enquiry" className="ml-1 underline decoration-2 underline-offset-2 hover:no-underline">Apply now →</Link>
    </div>
  );

  const brand = (big) => (
    <Link href="/" className="flex min-w-0 items-center gap-3 sm:gap-4" aria-label={`${g.schoolName} – home`}>
      <Logo size={big ? 'h-14 w-14 text-lg sm:h-16 sm:w-16' : 'h-10 w-10 text-sm sm:h-11 sm:w-11'} />
      <span className="min-w-0 leading-tight">
        <span className={cn('block truncate font-display font-bold text-navy-800', big ? 'text-lg sm:text-2xl md:text-[1.7rem]' : 'text-base sm:text-lg')}>{big ? <>{nameA}{nameB && <span className="text-gold-600">{nameB}</span>}</> : (g.shortName || g.schoolName)}</span>
        {big && g.tagline && <span className="block text-xs text-slate-600 sm:text-sm">{g.tagline}</span>}
        {big && g.affiliation && <span className="hidden text-xs font-semibold text-gold-700 sm:block">{g.affiliation}</span>}
      </span>
    </Link>
  );

  // ---------------------------------------------------------------- 2 · compact single row
  if (h.style === 'compact') {
    return (
      <>
        {admissionBanner}{topBar}
        <header className={cn('border-b border-slate-200 bg-white shadow-sm', stick)}>
          <div className="container-x flex items-center gap-4 py-2.5">
            {brand(false)}
            <nav className="mx-auto hidden items-center gap-0.5 lg:flex" aria-label="Main">
              {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} light />)}
              <EditSettings group="nav" label="Menu" className="ml-1" />
            </nav>
            <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
              {searchBtn('btn btn-ghost btn-sm px-2.5 text-base')}
              {ctaBtn('btn btn-gold hidden sm:inline-flex')}
              {menuBtn('btn btn-outline btn-sm lg:hidden')}
            </div>
          </div>
          {mobilePanel}
        </header>
      </>
    );
  }

  // ---------------------------------------------------------------- 3 · centred logo, menu underneath
  if (h.style === 'centered') {
    return (
      <>
        {admissionBanner}{topBar}
        <div className="bg-white pt-4">
          <div className="container-x flex flex-col items-center text-center">
            <Link href="/" className="flex flex-col items-center gap-2" aria-label={`${g.schoolName} – home`}>
              <Logo size="h-16 w-16 text-xl sm:h-20 sm:w-20" />
              <span className="font-display text-xl font-bold leading-tight text-navy-800 sm:text-3xl">{nameA}{nameB && <span className="text-gold-600">{nameB}</span>}</span>
              {(g.tagline || g.affiliation) && <span className="text-xs text-slate-600 sm:text-sm">{[g.tagline, g.affiliation].filter(Boolean).join(' · ')}</span>}
            </Link>
          </div>
        </div>
        <header className={cn('mt-3 border-b-4 border-navy-800 border-t border-t-slate-200 bg-white shadow-sm', stick)}>
          <nav className="container-x hidden items-center justify-center gap-0.5 py-1 lg:flex" aria-label="Main">
            {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} light />)}
            <EditSettings group="nav" label="Menu" className="ml-1" />
            <span className="ml-3 flex items-center gap-2">{searchBtn('btn btn-ghost btn-sm px-2.5 text-base')}{ctaBtn('btn btn-gold btn-sm')}</span>
          </nav>
          <div className="container-x flex items-center justify-between py-2 text-sm font-semibold text-navy-900 lg:hidden">
            <span className="truncate">{g.shortName || g.schoolName}</span>
            <span className="flex items-center gap-2">{searchBtn('btn btn-ghost btn-sm px-2')}{menuBtn('btn btn-outline btn-sm')}</span>
          </div>
          {mobilePanel}
        </header>
      </>
    );
  }

  // ---------------------------------------------------------------- 1 · classic three-tier (default)
  return (
    <>
      {admissionBanner}{topBar}
      <div className="border-b border-slate-200 bg-white">
        <div className="container-x flex items-center justify-between gap-4 py-3">
          {brand(true)}
          <div className="flex shrink-0 items-center gap-2">
            {searchBtn('btn btn-ghost btn-sm px-2.5 text-base')}
            {h.cta && h.ctaText && <Link href={safeUrl(h.ctaLink)} className="btn btn-outline hidden border-navy-800 sm:inline-flex">👤 {h.ctaText}</Link>}
            <Link href="/contact" className="btn btn-primary hidden sm:inline-flex">📞 Contact Us</Link>
            <button type="button" className="btn btn-outline lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Menu">{open ? '✕' : '☰'}</button>
          </div>
        </div>
      </div>
      <header className={cn('bg-navy-800 shadow-md', stick)}>
        <nav className="container-x hidden items-center gap-0.5 py-1 lg:flex" aria-label="Main">
          {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} />)}
          <EditSettings group="nav" label="Menu" className="ml-1" />
        </nav>
        <div className="container-x flex items-center justify-between py-2 text-sm font-semibold text-white lg:hidden">
          <span className="truncate">{g.shortName || g.schoolName}</span>
          <button type="button" className="rounded-lg bg-white/10 px-3 py-1 text-white" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav">{open ? 'Close' : 'Menu'} {open ? '✕' : '☰'}</button>
        </div>
        {mobilePanel}
      </header>
    </>
  );
}
