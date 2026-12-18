'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Img } from '@/components/ui.jsx';
import { EditSettings } from '@/components/editor/RecordButtons.jsx';
import { cn, initials, safeUrl } from '@/lib/utils.js';

function NavLink({ item, pathname, mobile, onNavigate }) {
  const active = (h) => h && (h === '/' ? pathname === '/' : pathname === h || pathname.startsWith(h + '/'));
  const kids = item.children || [];
  const isActive = active(item.href) || kids.some((k) => active(k.href));
  const [open, setOpen] = useState(false);
  if (!kids.length) {
    return <Link href={safeUrl(item.href)} onClick={onNavigate} className={cn('block rounded-lg px-3 py-2 text-sm font-semibold transition', mobile ? 'text-navy-900 hover:bg-navy-50' : 'text-navy-800 hover:bg-navy-50 hover:text-navy-950', isActive && 'text-gold-700')} aria-current={isActive ? 'page' : undefined}>{item.label}</Link>;
  }
  return (
    <div className={cn(!mobile && 'group relative')}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={cn('flex w-full items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold transition', mobile ? 'justify-between text-navy-900 hover:bg-navy-50' : 'text-navy-800 hover:bg-navy-50', isActive && 'text-gold-700')}>
        {item.label}<span aria-hidden className="text-xs">▾</span>
      </button>
      <div className={cn(mobile ? (open ? 'block pl-4' : 'hidden') : 'invisible absolute left-0 top-full z-50 min-w-56 translate-y-1 rounded-xl border border-slate-200 bg-white p-2 opacity-0 shadow-lift transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100')}>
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
  return (
    <>
      {g.admissionOpen && g.admissionNotice && (
        <div className="bg-gold-400 px-4 py-1.5 text-center text-sm font-semibold text-navy-950">
          {g.admissionNotice} <Link href="/admission-enquiry" className="ml-1 underline decoration-2 underline-offset-2 hover:no-underline">Apply now →</Link>
        </div>
      )}
      <div className="hidden bg-navy-950 text-xs text-white/80 md:block">
        <div className="container-x flex items-center justify-between gap-6 py-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            {c.address && <span className="max-w-md truncate">📍 {c.address.replace(/\n/g, ', ')}</span>}
            {c.phone && <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="hover:text-gold-300">📞 {c.phone}</a>}
            {c.email && <a href={`mailto:${c.email}`} className="hover:text-gold-300">✉️ {c.email}</a>}
          </div>
          <div className="flex items-center gap-3">
            {socials.map(([n, u, i]) => <a key={n} href={safeUrl(u)} target="_blank" rel="noopener noreferrer" aria-label={n} className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold hover:bg-gold-400 hover:text-navy-950">{i}</a>)}
            <EditSettings group="contact" label="Contact" />
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
        <div className="container-x flex items-center justify-between gap-4 py-2.5">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={`${g.schoolName} – home`}>
            {g.logo
              ? <Img src={g.logo} alt="" className="h-12 w-12 shrink-0 object-contain" loading="eager" />
              : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy-800 font-display text-lg font-bold text-gold-300 ring-2 ring-gold-400">{initials(g.shortName || g.schoolName)}</span>}
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-base font-bold text-navy-900 sm:text-lg md:text-xl">{g.schoolName}</span>
              {g.tagline && <span className="hidden truncate text-xs text-slate-500 sm:block">{g.tagline}</span>}
            </span>
          </Link>
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main">
            {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} />)}
            <EditSettings group="nav" label="Menu" className="ml-1" />
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/search" className="btn btn-ghost btn-sm px-2.5 text-base" aria-label="Search the website">🔍</Link>
            <Link href="/contact" className="btn btn-outline btn-sm hidden lg:inline-flex">Contact Us</Link>
            <Link href="/admission-enquiry" className="btn btn-gold btn-sm hidden sm:inline-flex">Admission Enquiry</Link>
            <button type="button" className="btn btn-outline btn-sm xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Menu">{open ? '✕' : '☰'}</button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-3 xl:hidden" aria-label="Mobile">
            {items.map((it) => <NavLink key={it.label + it.href} item={it} pathname={pathname} mobile onNavigate={() => setOpen(false)} />)}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/admission-enquiry" className="btn btn-gold">Admission Enquiry</Link>
              <Link href="/contact" className="btn btn-outline">Contact Us</Link>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
