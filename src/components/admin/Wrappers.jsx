'use client';
import { RESOURCES } from '@/lib/resources.js';
import { SETTINGS_GROUPS } from '@/lib/settingsForms.js';
import { ResourceManager } from '@/components/editor/ResourceManager.jsx';
import { SettingsForm } from '@/components/editor/RecordForm.jsx';
import ThemeEditor from './ThemeEditor.jsx';
import { PageTitle, Card, Guard } from './bits.jsx';

export function ResourcePage({ resource }) {
  const cfg = RESOURCES[resource];
  return (
    <Guard perm={cfg.module || resource}>
      <PageTitle title={cfg.plural} sub={cfg.hint} />
      <ResourceManager resource={resource} />
    </Guard>
  );
}

export function SettingsPage({ group }) {
  const g = SETTINGS_GROUPS[group];
  return (
    <Guard perm="settings">
      <PageTitle title={g.label} sub={g.help} />
      <Card>{group === 'theme' ? <ThemeEditor /> : <SettingsForm group={group} />}</Card>
    </Guard>
  );
}
