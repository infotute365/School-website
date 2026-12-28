import { notFound } from 'next/navigation';
import Inbox from '@/components/admin/Inbox.jsx';
export default function Page({ params, searchParams }) {
  if (!['enquiries', 'contact_enquiries', 'tender_queries', 'job_applications'].includes(params.kind)) notFound();
  return <Inbox kind={params.kind} initialStatus={['new', 'contacted', 'under_process', 'converted', 'rejected', 'replied', 'closed', 'shortlisted', 'interview', 'selected'].includes(searchParams?.status) ? searchParams.status : ''} initialVacancy={/^[a-f0-9]{24}$/i.test(searchParams?.vacancy || '') ? searchParams.vacancy : ''} />;
}
