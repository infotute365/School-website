import { Versions } from '@/components/admin/Screens.jsx';
export const metadata = { title: 'Version history' };
export default function Page({ searchParams }) { return <Versions resource={searchParams?.resource} docId={searchParams?.docId} />; }
