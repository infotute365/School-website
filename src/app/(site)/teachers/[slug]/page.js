import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectDB } from '@/lib/db.js';
import { Teacher } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, Avatar, Badge, RichText } from '@/components/ui.jsx';
import { EditRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { excerpt } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

async function load(slug) {
  await connectDB();
  const t = await Teacher.findOne({ slug, published: true }).lean();
  return t ? plain(t) : null;
}

export async function generateMetadata({ params }) {
  const t = await load(params.slug);
  if (!t) return { title: 'Teacher not found' };
  return buildMetadata({ title: `${t.name} – ${t.designation || 'Teacher'}`, description: excerpt(t.bio, 160) || `${t.name}, ${t.designation || ''} ${t.subject || ''}`, image: t.photo, path: `/teachers/${t.slug}`, type: 'profile' });
}

export default async function TeacherPage({ params }) {
  const t = await load(params.slug);
  if (!t) notFound();
  const rows = [['Subject', t.subject], ['Department', t.department], ['Qualification', t.qualification], ['Experience', t.experience]].filter((r) => r[1]);
  return (
    <>
      <PageHero title={t.name} subtitle={t.designation} crumbs={[{ label: 'Teachers', href: '/teachers' }, { label: t.name }]} />
      <Container className="py-12">
        <article className="relative grid gap-10 md:grid-cols-[300px_1fr]">
          <EditRecord resource="teachers" id={t.id} className="right-0 -top-4" />
          <div><Avatar own src={t.photo} name={t.name} className="aspect-[4/5] w-full text-7xl shadow-lift" /></div>
          <div>
            <div className="mb-6 flex flex-wrap gap-2">{t.subject && <Badge tone="gold">{t.subject}</Badge>}{t.department && <Badge tone="navy">{t.department}</Badge>}</div>
            <dl className="mb-8 grid gap-4 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k} className="rounded-xl border border-slate-200 p-4"><dt className="text-xs font-bold uppercase tracking-wider text-gold-600">{k}</dt><dd className="mt-1 font-medium text-navy-900">{v}</dd></div>)}</dl>
            {t.bio && <><h2 className="mb-3 font-display text-2xl font-bold text-navy-900">About</h2><RichText html={t.bio} /></>}
            {t.showContact && (t.email || t.phone) && (
              <div className="mt-8 rounded-xl bg-navy-50 p-4 text-sm">
                {t.email && <p>✉️ <a className="link" href={`mailto:${t.email}`}>{t.email}</a></p>}
                {t.phone && <p className="mt-1">📞 <a className="link" href={`tel:${t.phone.replace(/\s/g, '')}`}>{t.phone}</a></p>}
              </div>
            )}
          </div>
        </article>
        <p className="mt-10"><Link href="/teachers" className="link">← All teachers</Link></p>
      </Container>
    </>
  );
}
