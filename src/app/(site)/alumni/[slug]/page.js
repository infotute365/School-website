import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { getAlumnus } from '@/lib/site.js';
import { Container, PageHero, RichText, Img } from '@/components/ui.jsx';
import SocialIcons, { SOCIAL_KEYS } from '@/components/site/Social.jsx';
import { RoleBadge } from '@/components/site/AlumniBoard.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { excerpt } from '@/lib/utils.js';
import { safeUrl } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

const LABEL = { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube', twitter: 'X / Twitter', website: 'Website' };
async function load(slug) { await connectDB(); return getAlumnus(slug); }
const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

export async function generateMetadata({ params }) {
  const r = await load(params.slug);
  if (!r) return { title: 'Alumnus not found' };
  const a = r.alumnus;
  return buildMetadata({ title: `${a.name} – Batch ${a.batch}`, description: excerpt(a.bio || [a.profession, a.organisation].filter(Boolean).join(', ') || 'Alumni profile', 160), path: `/alumni/${a.slug || a.id}`, image: a.photo });
}

export default async function AlumnusPage({ params }) {
  const r = await load(params.slug);
  if (!r) notFound();
  const { alumnus: a, mates } = r;
  const links = SOCIAL_KEYS.filter((k) => a[k]);
  const wins = String(a.achievements || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 20);
  return (
    <>
      <PageHero title={a.name} crumbs={[{ label: 'Alumni', href: '/alumni' }, { label: a.name }]} />
      <Container className="py-10">
        <div className="relative mb-8 flex flex-col items-center gap-6 rounded-2xl bg-gradient-to-br from-navy-900 to-navy-700 p-6 text-white sm:flex-row sm:p-8">
          <EditRecord resource="alumni" id={a.id} />
          <div className="relative shrink-0">
            <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-navy-100 to-gold-200 font-display text-4xl font-bold text-navy-800 shadow-lift sm:h-36 sm:w-36">
              {a.photo ? <Img src={a.photo} alt={a.name} className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden>{initials(a.name)}</span>}
            </div>
            <RoleBadge role={a.role} className="!text-[11px]" />
          </div>
          <div className="text-center sm:text-left">
            <h2 className="font-display text-3xl font-bold">{a.name}</h2>
            <p className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="rounded-full bg-gold-400 px-3 py-1 text-xs font-bold text-navy-950">Batch {a.batch}</span>
              {a.term && <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-navy-800">Term {a.term}</span>}
            </p>
            {(a.profession || a.organisation) && <p className="mt-3 text-white/90">{[a.profession, a.organisation].filter(Boolean).join(', ')}</p>}
            {a.city && <p className="text-sm text-white/75">📍 {a.city}</p>}
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            {(a.story || a.bio) && (
              <section className="card p-6"><h3 className="mb-3 font-display text-xl font-bold text-navy-900">About</h3>
                {a.story ? <RichText html={a.story} /> : <p className="italic text-slate-700">“{a.bio}”</p>}
              </section>
            )}
            {wins.length > 0 && (
              <section className="card p-6"><h3 className="mb-3 font-display text-xl font-bold text-navy-900">Achievements</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-slate-700">{wins.map((w, i) => <li key={i}>{w}</li>)}</ul>
              </section>
            )}
          </div>
          <aside className="space-y-6">
            {links.length > 0 && (
              <section className="card p-6"><h3 className="mb-3 font-display text-xl font-bold text-navy-900">Find {a.name.split(' ')[0]} on</h3>
                <ul className="space-y-2">{links.map((k) => <li key={k}><a href={safeUrl(a[k])} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy-800 transition hover:border-gold-400 hover:bg-gold-50">{LABEL[k]}<span aria-hidden>↗</span></a></li>)}</ul>
                <SocialIcons item={a} name={a.name} className="mt-4" />
              </section>
            )}
          </aside>
        </div>
        {mates.length > 0 && (
          <section className="mt-10"><h3 className="mb-4 font-display text-2xl font-bold text-navy-900">Classmates from Batch {a.batch}</h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {mates.map((m) => (
                <Link key={m.id} href={`/alumni/${m.slug || m.id}`} className="card card-hover flex flex-col items-center p-4 text-center">
                  <span className="relative mb-4 block"><span className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-navy-100 to-gold-200 font-display font-bold text-navy-800">{m.photo ? <Img src={m.photo} alt="" className="absolute inset-0 h-full w-full object-cover" /> : initials(m.name)}</span><RoleBadge role={m.role} className="!text-[8px] !px-2" /></span>
                  <span className="text-sm font-semibold text-navy-900">{m.name}</span>
                  {m.profession && <span className="mt-0.5 line-clamp-2 text-xs text-slate-500">{m.profession}</span>}
                </Link>
              ))}
            </div>
          </section>
        )}
        <p className="mt-10"><Link href="/alumni" className="link font-semibold">← Back to all alumni</Link></p>
      </Container>
    </>
  );
}
