import Link from 'next/link';
import { Container, PageHero, Avatar, RichText, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { stripHtml, excerpt } from '@/lib/utils.js';

const href = (l) => `/leadership/${l.slug}`;

export function LeaderCard({ l }) {
  return (
    <Link href={href(l)} className="card card-hover group flex gap-5 p-5 text-left">
      <Avatar src={l.photo} name={l.name} rounded="rounded-full" className="h-24 w-24 shrink-0 shadow-card ring-2 ring-gold-400 sm:h-28 sm:w-28" />
      <span className="min-w-0">
        {l.designation && <span className="block text-xs font-bold uppercase tracking-widest text-gold-600">{l.designation}</span>}
        <span className="mt-0.5 block font-display text-xl font-bold text-navy-900 group-hover:text-navy-600">{l.name}</span>
        <span className="mt-2 line-clamp-3 block text-sm text-slate-600">{l.quote || excerpt(stripHtml(l.message), 170)}</span>
        <span className="mt-2 inline-block text-sm font-semibold text-navy-700">Read full message →</span>
      </span>
    </Link>
  );
}

// One leader's message: blue profile panel on the left, quote + message + signature on the right.
export function LeaderPage({ leader, others = [], school }) {
  const title = `${leader.designation || 'Leadership'}’s Message`;
  return (
    <>
      <PageHero title={title} eyebrow="Leadership" crumbs={[{ label: 'Leadership', href: '/leadership' }, { label: title }]} />
      <Container size="wide" className="py-12 md:py-16">
        <div className="mb-4 flex justify-end gap-2"><AddRecord resource="leaders" label="Add leader message" /></div>
        <article className="relative grid overflow-hidden rounded-3xl bg-white shadow-lift ring-1 ring-slate-200 lg:grid-cols-[320px_minmax(0,1fr)]">
          <EditRecord resource="leaders" id={leader.id} />
          <aside className="flex flex-col items-center bg-gradient-to-b from-navy-900 to-navy-700 px-8 py-10 text-center text-white lg:py-14">
            <Avatar own src={leader.photo} name={leader.name} rounded="rounded-full" className="h-44 w-44 border-4 border-white/30 shadow-lift sm:h-52 sm:w-52" />
            <h2 className="mt-6 font-display text-2xl font-bold uppercase tracking-wide">{leader.name}</h2>
            {leader.designation && <p className="mt-2 rounded-full bg-gold-500 px-4 py-1 text-sm font-semibold text-white">{leader.designation}</p>}
            {leader.qualification && <p className="mt-4 text-sm text-white/75">{leader.qualification}</p>}
            {school && <p className="mt-auto pt-8 text-xs uppercase tracking-widest text-white/50">{school}</p>}
          </aside>
          <div className="min-w-0 p-6 sm:p-10 lg:p-12">
            {leader.quote && (
              <blockquote className="mb-8 border-l-4 border-gold-500 pl-5 font-display text-xl italic leading-relaxed text-navy-800 sm:text-2xl">
                “{leader.quote}”
              </blockquote>
            )}
            <RichText html={leader.message} className="max-w-none" />
            <div className="mt-10 border-t border-slate-200 pt-5">
              <p className="font-display text-2xl text-navy-900">{leader.name}</p>
              <p className="text-sm text-slate-600">{[leader.designation, school].filter(Boolean).join(', ')}</p>
            </div>
          </div>
        </article>
        {others.length > 0 && (
          <section className="mt-14" aria-labelledby="more-leaders">
            <h2 id="more-leaders" className="mb-5 font-display text-2xl font-bold text-navy-900">More leadership messages</h2>
            <div className="grid gap-5 md:grid-cols-2">{others.map((l) => <LeaderCard key={l.id} l={l} />)}</div>
          </section>
        )}
      </Container>
    </>
  );
}

export function LeadershipIndex({ leaders }) {
  return (
    <>
      <PageHero title="Leadership Messages" eyebrow="From the desk of" crumbs={[{ label: 'Leadership' }]} />
      <Container className="py-14 md:py-20">
        <div className="mb-4 flex justify-end"><AddRecord resource="leaders" label="Add leader message" /></div>
        {!leaders.length ? <EmptyState title="Messages coming soon" text="Leadership messages have not been published yet." /> : (
          <div className="grid gap-5 md:grid-cols-2">{leaders.map((l) => <LeaderCard key={l.id} l={l} />)}</div>
        )}
      </Container>
    </>
  );
}
