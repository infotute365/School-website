import { Guard, PageTitle } from '@/components/admin/bits.jsx';
import CleanupAdmin from '@/components/admin/CleanupAdmin.jsx';
export const metadata = { title: 'Data clean-up' };
export default function Page() {
  return (
    <Guard perm="cleanup">
      <PageTitle title="Data clean-up" sub="Delete old notices, news, events, calendar entries, gallery albums and toppers by date range." />
      <CleanupAdmin />
    </Guard>
  );
}
