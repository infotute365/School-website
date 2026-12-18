'use client';
import { useState } from 'react';
import { RESOURCES } from '@/lib/resources.js';
import { SETTINGS_GROUPS } from '@/lib/settingsForms.js';
import { useMe } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';
import { ResourceManager } from '@/components/editor/ResourceManager.jsx';
import { SettingsForm } from '@/components/editor/RecordForm.jsx';
import { PageTitle, Card, Guard, NoAccess } from './bits.jsx';

export function ResourcePage({ resource }) {
  const cfg = RESOURCES[resource];
  return (
    <Guard perm={cfg.module || resource}>
      <PageTitle title={cfg.plural} sub={cfg.hint} />
      <ResourceManager resource={resource} />
    </Guard>
  );
}

export function MessagesPage() {
  const me = useMe();
  const [tab, setTab] = useState('chairman');
  if (!can(me, 'messages')) return <NoAccess />;
  return (
    <div>
      <PageTitle title="Chairman & Principal messages" sub="Photo, message text and layout for the two message pages and the homepage preview." />
      <div className="mb-5 flex gap-2" role="tablist">
        {[['chairman', 'Chairman'], ['principal', 'Principal']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${tab === k ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{l}</button>
        ))}
      </div>
      <ResourceManager key={tab} resource={tab} />
    </div>
  );
}

export function SettingsPage({ group }) {
  const g = SETTINGS_GROUPS[group];
  return (
    <Guard perm="settings">
      <PageTitle title={g.label} sub={g.help} />
      <Card><SettingsForm group={group} /></Card>
    </Guard>
  );
}
