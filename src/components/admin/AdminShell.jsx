'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ToastProvider, MeContext } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';
import { api } from '@/lib/client.js';
import { cn } from '@/lib/utils.js';

const NAV = [
  { group: 'Overview', items: [
    { href: '/admin', label: 'Dashboard', icon: '🏠', exact: true },
    { href: '/?edit=1', label: 'Edit website visually', icon: '✎', perm: 'pages', external: true },
    { href: '/admin/pages', label: 'Pages', icon: '📄', perm: 'pages' },
    { href: '/admin/help', label: 'Help & tutorials', icon: '📘' },
  ] },
  { group: 'Content', items: [
    { href: '/admin/r/banners', label: 'Banners / sliders', icon: '🖼️', perm: 'banners' },
    { href: '/admin/r/leaders', label: 'Leadership messages', icon: '💬', perm: 'messages' },
    { href: '/admin/r/notices', label: 'Notice board', icon: '📌', perm: 'notices' },
    { href: '/admin/r/events', label: 'Events', icon: '🗓️', perm: 'events' },
    { href: '/admin/calendar', label: 'Academic calendar', icon: '📅', perm: 'calendar' },
    { href: '/admin/r/news', label: 'News & activities', icon: '📰', perm: 'news' },
    { href: '/admin/r/albums', label: 'Gallery', icon: '📸', perm: 'gallery' },
    { href: '/admin/r/awards', label: 'Awards & achievements', icon: '🏅', perm: 'awards' },
    { href: '/admin/r/council', label: 'Student council', icon: '🎖️', perm: 'council' },
    { href: '/admin/r/alumni', label: 'Alumni', icon: '🎓', perm: 'alumni' },
    { href: '/admin/r/tenders', label: 'Tenders', icon: '📑', perm: 'tenders' },
    { href: '/admin/r/vacancies', label: 'Careers (vacancies)', icon: '💼', perm: 'careers' },
    { href: '/admin/r/toppers', label: 'Toppers', icon: '🏆', perm: 'toppers' },
    { href: '/admin/r/teachers', label: 'Teachers', icon: '👩‍🏫', perm: 'teachers' },
    { href: '/admin/r/staff', label: 'Staff', icon: '🧑‍💼', perm: 'staff' },
    { href: '/admin/r/documents', label: 'Mandatory documents', icon: '📑', perm: 'documents' },
  ] },
  { group: 'Enquiries', items: [
    { href: '/admin/inbox/enquiries', label: 'Admission enquiries', icon: '🎓', perm: 'enquiries' },
    { href: '/admin/inbox/contact_enquiries', label: 'Contact enquiries', icon: '✉️', perm: 'contact_enquiries' },
    { href: '/admin/inbox/job_applications', label: 'Job applications', icon: '🧑‍💻', perm: 'job_applications' },
    { href: '/admin/inbox/tender_queries', label: 'Tender queries', icon: '📨', perm: 'tender_queries' },
  ] },
  { group: 'Workflow', items: [
    { href: '/admin/approvals', label: 'Approvals', icon: '✅', badge: true },
    { href: '/admin/versions', label: 'Version history', icon: '🕘', perm: 'versions' },
  ] },
  { group: 'Site settings', items: [
    { href: '/admin/settings/general', label: 'Website settings', icon: '⚙️', perm: 'settings' },
    { href: '/admin/settings/theme', label: 'Theme & appearance', icon: '🎨', perm: 'settings' },
    { href: '/admin/settings/contact', label: 'Contact information', icon: '📞', perm: 'settings' },
    { href: '/admin/settings/social', label: 'Social media', icon: '🔗', perm: 'settings' },
    { href: '/admin/settings/nav', label: 'Navigation menu', icon: '☰', perm: 'settings' },
    { href: '/admin/settings/footer', label: 'Footer', icon: '⬇️', perm: 'settings' },
    { href: '/admin/settings/seo', label: 'SEO', icon: '🔎', perm: 'settings' },
    { href: '/admin/settings/facebook', label: 'Facebook integration', icon: '👍', perm: 'settings' },
  ] },
  { group: 'System', items: [
    { href: '/admin/users', label: 'Users & roles', icon: '👥', perm: 'users' },
    { href: '/admin/backup', label: 'Backup & restore', icon: '💾', perm: 'backup' },
    { href: '/admin/cleanup', label: 'Data clean-up', icon: '🧹', perm: 'cleanup' },
    { href: '/admin/activity', label: 'Activity log', icon: '📜', perm: 'activity' },
  ] },
];

export default function AdminShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (user.mustChangePassword && !pathname.startsWith('/admin/account')) router.replace('/admin/account?force=1');
  }, [user.mustChangePassword, pathname, router]);
  useEffect(() => {
    api('/api/admin/changes?status=pending').then((r) => setPending(r.pending)).catch((e) => { if (e.status === 401) window.location.href = '/admin/login'; });
  }, [pathname]);

  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/admin/login'; };
  const isActive = (i) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + '/'));

  const sidebar = (
    <nav className="flex h-full flex-col overflow-y-auto bg-navy-950 px-3 py-4 text-sm text-white/80" aria-label="Admin">
      <Link href="/admin" className="mb-5 flex items-center gap-2 px-2 font-display text-lg font-bold text-white"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-400 text-navy-950">A</span> Admin panel</Link>
      {NAV.map((g) => {
        const items = g.items.filter((i) => !i.perm || can(user, i.perm));
        if (!items.length) return null;
        return (
          <div key={g.group} className="mb-4">
            <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-widest text-white/40">{g.group}</p>
            {items.map((i) => (
              <Link key={i.href} href={i.href} {...(i.external ? { target: '_blank' } : {})} className={cn('flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition hover:bg-white/10', isActive(i) && !i.external && 'bg-gold-400 font-semibold text-navy-950 hover:bg-gold-400')}>
                <span className="w-5 text-center" aria-hidden>{i.icon}</span><span className="flex-1">{i.label}</span>
                {i.badge && pending > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{pending}</span>}
              </Link>
            ))}
          </div>
        );
      })}
    </nav>
  );

  return (
    <MeContext.Provider value={user}>
      <ToastProvider>
        <div className="min-h-screen bg-slate-100">
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block print:hidden">{sidebar}</aside>
          {open && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} /><div className="absolute inset-y-0 left-0 w-72">{sidebar}</div></div>}
          <div className="lg:pl-64 print:pl-0">
            <header className="sticky top-0 z-30 print:hidden flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
              <button className="btn btn-outline btn-sm lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
              <Link href="/" target="_blank" className="btn btn-ghost btn-sm">View website ↗</Link>
              <div className="ml-auto flex items-center gap-3 text-sm">
                <span className="hidden text-right leading-tight sm:block"><b className="block text-navy-900">{user.name}</b><span className="text-xs text-slate-500">{user.roleName}</span></span>
                <Link href="/admin/account" className="btn btn-outline btn-sm">Account</Link>
                <button className="btn btn-ghost btn-sm" onClick={logout}>Sign out</button>
              </div>
            </header>
            <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
          </div>
        </div>
      </ToastProvider>
    </MeContext.Provider>
  );
}
