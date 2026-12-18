import { notFound } from 'next/navigation';
import Inbox from '@/components/admin/Inbox.jsx';
export default function Page({ params }) {
  if (!['enquiries', 'contact_enquiries'].includes(params.kind)) notFound();
  return <Inbox kind={params.kind} />;
}
