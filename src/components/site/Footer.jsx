import Link from 'next/link';
import { Img } from '@/components/ui.jsx';
import { EditSettings } from '@/components/editor/RecordButtons.jsx';
import { initials, safeUrl } from '@/lib/utils.js';

export default function Footer({ settings }) {
  const { general: g, contact: c, social: s, footer: f } = settings;
  const socials = [['Facebook', s.facebook], ['Instagram', s.instagram], ['YouTube', s.youtube], ['X / Twitter', s.twitter], ['LinkedIn', s.linkedin]].filter((x) => x[1]);
  const year = new Date().getFullYear();
  return (
    <footer className="relative bg-navy-950 text-white/75">
      <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" aria-hidden />
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="flex items-center gap-3">
            {g.logo ? <Img src={g.logo} alt="" className="h-12 w-12 object-contain" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-800 font-display font-bold text-gold-300 ring-2 ring-gold-400">{initials(g.shortName || g.schoolName)}</span>}
            <p className="font-display text-xl font-bold text-white">{g.schoolName}</p>
          </div>
          {f.about && <p className="mt-4 text-sm leading-relaxed">{f.about}</p>}
          {g.affiliation && <p className="mt-3 text-xs text-gold-300">{g.affiliation}</p>}
          {socials.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {socials.map(([n, u]) => <li key={n}><a href={safeUrl(u)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-3 py-1 text-xs font-semibold hover:border-gold-400 hover:text-gold-300">{n}</a></li>)}
            </ul>
          )}
          <div className="mt-4"><EditSettings group="footer" label="Footer" /></div>
        </div>
        {(f.columns || []).map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-4 font-display text-base font-bold text-white">{col.title}</h2>
            <ul className="space-y-2 text-sm">
              {(col.links || []).map((l) => <li key={l.label + l.href}><Link href={safeUrl(l.href)} className="transition hover:text-gold-300">{l.label}</Link></li>)}
            </ul>
          </nav>
        ))}
        <div>
          <h2 className="mb-4 font-display text-base font-bold text-white">Contact</h2>
          <ul className="space-y-3 text-sm">
            {c.address && <li className="whitespace-pre-line">📍 {c.address}</li>}
            {c.phone && <li><a href={`tel:${c.phone.replace(/\s/g, '')}`} className="hover:text-gold-300">📞 {c.phone}</a></li>}
            {c.email && <li><a href={`mailto:${c.email}`} className="break-all hover:text-gold-300">✉️ {c.email}</a></li>}
            {c.officeHours && <li>🕘 {c.officeHours}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs sm:flex-row">
          <p>{f.copyright || `© ${year} ${g.schoolName}. All rights reserved.`}</p>
          <p className="flex gap-4"><Link href="/track" className="hover:text-gold-300">Track application</Link><Link href="/privacy-policy" className="hover:text-gold-300">Privacy Policy</Link><Link href="/terms-and-conditions" className="hover:text-gold-300">Terms</Link><Link href="/admin" className="hover:text-gold-300">Staff login</Link></p>
        </div>
      </div>
    </footer>
  );
}
