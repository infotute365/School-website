import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { Teacher } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { pageParams, escapeRegex } from '@/lib/site.js';
import { Container, PageHero, Avatar, Badge, Pagination, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Our Teachers', description: 'Meet the dedicated teachers and faculty of our school.', path: '/teachers' });

export default async function Teachers({ searchParams }) {
  await connectDB();
  const q = String(searchParams.q || '').trim().slice(0, 80);
  const dept = String(searchParams.department || '');
  const { page, size, skip } = pageParams(searchParams, 12);
  const f = { published: true, ...(dept && { department: dept }), ...(q && { name: { $regex: escapeRegex(q), $options: 'i' } }) };
  const [rows, total, depts] = await Promise.all([Teacher.find(f).select('-bio').sort({ order: 1, name: 1 }).skip(skip).limit(size).lean(), Teacher.countDocuments(f), Teacher.distinct('department', { published: true })]);
  const items = rows.map(plain);
  return (
    <>
      <PageHero title="Our Teachers" subtitle="Experienced, qualified and passionate educators." crumbs={[{ label: 'Teachers' }]} />
      <Container className="py-12">
        <form className="mb-8 grid gap-3 md:grid-cols-[1fr_240px_auto]" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search by teacher name…" className="input" aria-label="Search teachers by name" />
          <select name="department" defaultValue={dept} className="input" aria-label="Department"><option value="">All departments / subjects</option>{depts.filter(Boolean).sort().map((d) => <option key={d} value={d}>{d}</option>)}</select>
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="mb-6 flex justify-end"><AddRecord resource="teachers" label="Add teacher" /></div>
        {!items.length ? <EmptyState title="No teachers found" text="Try a different name or department." /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((t) => (
              <div key={t.id} className="relative">
                <EditRecord resource="teachers" id={t.id} className="z-30" />
                <Link href={`/teachers/${t.slug}`} className="card card-hover group block overflow-hidden text-center">
                  <Avatar src={t.photo} name={t.name} rounded="rounded-none" className="aspect-[4/5] w-full text-6xl" />
                  <div className="p-4">
                    <h2 className="font-bold text-navy-900 group-hover:text-navy-600">{t.name}</h2>
                    <p className="text-sm text-slate-500">{t.designation}</p>
                    <div className="mt-2 flex flex-wrap justify-center gap-1">{t.subject && <Badge tone="gold">{t.subject}</Badge>}{t.department && t.department !== t.subject && <Badge tone="navy">{t.department}</Badge>}</div>
                    {t.experience && <p className="mt-2 text-xs text-slate-500">{t.experience} experience</p>}
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / size)} basePath="/teachers" params={{ q, department: dept }} />
      </Container>
    </>
  );
}
