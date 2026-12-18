import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth.js';
import LoginForm from '@/components/admin/LoginForm.jsx';
import { getSiteSettings } from '@/lib/site.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin sign in', robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSession()) redirect('/admin');
  let name = 'School';
  try { name = (await getSiteSettings()).general.schoolName; } catch { /* db offline */ }
  return <LoginForm school={name} />;
}
