import { Guard, PageTitle } from '@/components/admin/bits.jsx';
import CalendarAdmin from '@/components/admin/CalendarAdmin.jsx';
export const metadata = { title: 'Academic calendar' };
export default function Page() {
  return (
    <Guard perm="calendar">
      <PageTitle title="Academic calendar" sub="Click a date to add an entry, or import the whole year from Excel." />
      <CalendarAdmin />
    </Guard>
  );
}
