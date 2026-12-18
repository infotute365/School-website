import { notFound } from 'next/navigation';
import { SETTINGS_GROUPS } from '@/lib/settingsForms.js';
import { SettingsPage } from '@/components/admin/Wrappers.jsx';
export default function Page({ params }) {
  if (!Object.prototype.hasOwnProperty.call(SETTINGS_GROUPS, params.group)) notFound();
  return <SettingsPage group={params.group} />;
}
