import { notFound } from 'next/navigation';
import { RESOURCES } from '@/lib/resources.js';
import { ResourcePage } from '@/components/admin/Wrappers.jsx';
export default function Page({ params }) {
  if (!Object.prototype.hasOwnProperty.call(RESOURCES, params.resource)) notFound();
  return <ResourcePage resource={params.resource} />;
}
