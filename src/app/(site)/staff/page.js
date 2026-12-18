import Link from 'next/link';
import { connectDB } from '@/lib/db.js';
import { Staff } from '@/models/index.js';
import { plain } from '@/lib/content.js';
import { Container, PageHero, Avatar, Badge, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { buildMetadata } from '@/lib/seo.js';
import { cn } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Our Staff', description: 'The non-teaching staff who keep our school running.', path: '/staff' });

export default async function StaffPage({ searchParams }) {
  await connectDB();
  const dept = String(searchParams.department || '');
  const all = (await Staff.find({ published: true }).sort({ order: 1, name: 1 }).lean()).map(plain);
  const depts = [...new Set(all.map((s) => s.department).filter(Boolean))].sort();
  const items = dept ? all.filter((s) => s.department === dept) : all;
  return (
    <>
      <PageHero title="Our Staff" subtitle="The administrative and support team." crumbs={[{ label: 'Staff' }]} />
      <Container className="py-12">
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Link href="/staff" className={cn('btn btn-sm', !dept ? 'btn-primary' : 'btn-outline')}>All</Link>
          {depts.map((d) => <Link key={d} href={`/staff?department=${encodeURIComponent(d)}`} className={cn('btn btn-sm', dept === d ? 'btn-primary' : 'btn-outline')}>{d}</Link>)}
          <span className="ml-auto"><AddRecord resource="staff" label="Add staff member" /></span>
        </div>
        {!items.length ? <EmptyState title="No staff profiles yet" /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((s) => (
              <article key={s.id} className="card relative p-5 text-center">
                <EditRecord resource="staff" id={s.id} />
                <Avatar src={s.photo} name={s.name} rounded="rounded-full" className="mx-auto h-28 w-28 text-4xl ring-4 ring-gold-200" />
                <h2 className="mt-4 font-bold text-navy-900">{s.name}</h2>
                <p className="text-sm text-slate-500">{s.designation}</p>
                {s.department && <Badge tone="navy" className="mt-2">{s.department}</Badge>}
                {s.description && <p className="mt-3 text-sm text-slate-600">{s.description}</p>}
              </article>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
