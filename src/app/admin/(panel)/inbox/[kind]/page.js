import { notFound } from 'next/navigation';
import Inbox from '@/components/admin/Inbox.jsx';
export default function Page({ params, searchParams }) {
  if (!['enquiries', 'contact_enquiries', 'tender_queries'].includes(params.kind)) notFound();
  return <Inbox kind={params.kind} initialStatus={['new', 'contacted', 'under_process', 'converted', 'rejected', 'replied', 'closed'].includes(searchParams?.status) ? searchParams.status : ''} />;
}
