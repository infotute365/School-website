import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="font-display text-7xl font-bold text-gold-500">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">We couldn’t find that page</h1>
      <p className="mx-auto mt-3 max-w-md text-slate-600">It may have moved or no longer be available. Try the search or go back to the homepage.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/" className="btn btn-primary">Homepage</Link><Link href="/search" className="btn btn-outline">Search</Link></div>
    </div>
  );
}
