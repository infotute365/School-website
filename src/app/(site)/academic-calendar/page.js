import { connectDB } from '@/lib/db.js';
import { getCalendarFeed } from '@/lib/site.js';
import { PageHero } from '@/components/ui.jsx';
import CalendarBoard from '@/components/site/CalendarBoard.jsx';
import { AddRecord } from '@/components/editor/RecordButtons.jsx';
import { Container } from '@/components/ui.jsx';
import { buildMetadata } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => buildMetadata({ title: 'Academic Calendar', description: 'School holidays, examinations, parent-teacher meetings, activities and events for the academic year.', path: '/academic-calendar' });

export default async function CalendarPage() {
  await connectDB();
  const feed = await getCalendarFeed();
  return (
    <>
      <PageHero title="Academic Calendar" subtitle="Holidays, examinations, parent-teacher meetings, activities and events." crumbs={[{ label: 'Academic calendar' }]} />
      <Container className="py-12">
        <CalendarBoard
          feed={feed}
          actions={<><a href="/api/calendar/ics" className="btn btn-outline btn-sm">⬇ Add to my calendar (.ics)</a><AddRecord resource="calendar" label="Add entry" /></>}
        />
      </Container>
    </>
  );
}
