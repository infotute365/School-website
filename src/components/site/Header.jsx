'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Img } from '@/components/ui.jsx';
import { EditSettings } from '@/components/editor/RecordButtons.jsx';
import { cn, initials, safeUrl } from '@/lib/utils.js';

// Desktop links sit on the blue menu bar (white text); mobile links sit on a white panel.
function NavLink({ item, pathname, mobile, onNavigate }) {
  const active = (h) => h && (h === '/' ? pathname === '/' : pathname === h || pathname.startsWith(h + '/'));
  const kids = item.children || [];
  const isActive = active(item.href) || kids.some((k) => active(k.href));
  const [open, setOpen] = useState(false);
  const base = 'block rounded-lg px-3 py-2.5 text-sm font-semibold transition';
  const tone = mobile ? 'text-navy-900 hover:bg-navy-50' : cn('text-white/90 hover:bg-white/10 hover:text-white', isActive && 'bg-white/15 text-white');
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
  useEffect(() => setOpen(false), [pathname]);
  const items = settings.nav.items || [];
  const socials = [['Facebook', s.facebook, 'f'], ['Instagram', s.instagram, 'ig'], ['YouTube', s.youtube, '▶'], ['X', s.twitter, '𝕏'], ['LinkedIn', s.linkedin, 'in']].filter((x) => x[1]);
  // "The Scholar School, Guwahati" → the part after the last comma is shown in green, as on the reference design.
  const cut = g.schoolName.lastIndexOf(',');
  const nameA = cut > 0 ? g.schoolName.slice(0, cut + 1) : g.schoolName;
  const nameB = cut > 0 ? g.schoolName.slice(cut + 1) : '';
  return (
    <>
      {g.admissionOpen && g.admissionNotice && (
        <div className="bg-gold-500 px-4 py-1.5 text-center text-sm font-semibold text-white">
          {g.admissionNotice} <Link href="/admission-enquiry" className="ml-1 underline decoration-2 underline-offset-2 hover:no-underline">Apply now →</Link>
        </div>
      )}
      {/* 1 · contact bar */}
      <div className="hidden bg-navy-950 text-xs text-white/85 md:block">
        <div className="container-x flex items-center justify-between gap-6 py-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            {c.phone && <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="hover:text-gold-300">📞 {c.phone}</a>}
            {c.email && <a href={`mailto:${c.email}`} className="hover:text-gold-300">✉️ {c.email}</a>}
            {c.officeHours && <span>🕘 {c.officeHours}</span>}
            {c.address && <span className="max-w-md truncate">📍 {c.address.replace(/\n/g, ', ')}</span>}
          </div>
          <div className="flex items-center gap-2">
            {socials.map(([n, u, i]) => <a key={n} href={safeUrl(u)} target="_blank" rel="noopener noreferrer" aria-label={n} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold hover:bg-gold-500 hover:text-white">{i}</a>)}
            <EditSettings group="contact" label="Contact" />
          </div>
        </div>
      </div>
      {/* 2 · identity row */}
      <div className="border-b border-slate-200 bg-white">
        <div className="container-x flex items-center justify-between gap-4 py-3">
          <Link href="/" className="flex min-w-0 items-center gap-3 sm:gap-4" aria-label={`${g.schoolName} – home`}>
            {g.logo
              ? <Img src={g.logo} alt="" className="h-14 w-14 shrink-0 object-contain sm:h-16 sm:w-16" loading="eager" />
              : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy-800 font-display text-lg font-bold text-gold-300 ring-2 ring-gold-400 sm:h-16 sm:w-16">{initials(g.shortName || g.schoolName)}</span>}
            <span className="min-w-0 leading-tight">
              <span className="block font-display text-lg font-bold text-navy-800 sm:text-2xl md:text-[1.7rem]">{nameA}{nameB && <span className="text-gold-600">{nameB}</span>}</span>
              {g.tagline && <span className="block text-xs text-slate-600 sm:text-sm">{g.tagline}</span>}
              {g.affiliation && <span className="hidden text-xs font-semibold text-gold-700 sm:block">{g.affiliation}</span>}
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/search" className="btn btn-ghost btn-sm px-2.5 text-base" aria-label="Search the website">🔍</Link>
            <Link href="/admission-enquiry" className="btn btn-outline hidden border-navy-800 sm:inline-flex">👤 Apply Now</Link>
            <Link href="/contact" className="btn btn-primary hidden sm:inline-flex">📞 Contact Us</Link>
            <button type="button" className="btn btn-outline lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Menu">{open ? '✕' : '☰'}</button>
          </div>
        </div>
      </div>
      {/* 3 · menu bar */}
      <header className="sticky top-0 z-50 bg-navy-800 shadow-md">
        <nav className="container-x hidden items-center gap-0.5 py-1 lg:flex" aria-label="Main">
          {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} />)}
          <EditSettings group="nav" label="Menu" className="ml-1" />
        </nav>
        <div className="container-x flex items-center justify-between py-2 text-sm font-semibold text-white lg:hidden">
          <span className="truncate">{g.shortName || g.schoolName}</span>
          <button type="button" className="rounded-lg bg-white/10 px-3 py-1 text-white" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav">{open ? 'Close' : 'Menu'} {open ? '✕' : '☰'}</button>
        </div>
        {open && (
          <nav id="mobile-nav" className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-3 lg:hidden" aria-label="Mobile">
            {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} mobile onNavigate={() => setOpen(false)} />)}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/admission-enquiry" className="btn btn-gold">Apply Now</Link>
              <Link href="/contact" className="btn btn-outline">Contact Us</Link>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
