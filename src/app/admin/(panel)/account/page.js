import { Account } from '@/components/admin/Screens.jsx';
export const metadata = { title: 'My account' };
export default function Page({ searchParams }) { return <Account force={searchParams?.force === '1'} />; }
