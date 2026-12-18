import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth.js';
import AdminShell from '@/components/admin/AdminShell.jsx';

export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }) {
  const user = await getSession();
  if (!user) redirect('/admin/login');
  return <AdminShell user={user}>{children}</AdminShell>;
}
