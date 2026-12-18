'use client';
export default function SiteError({ reset }) {
  return (
    <div className="container-x py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-navy-900">We’re having trouble loading this page</h1>
      <p className="mx-auto mt-3 max-w-md text-slate-600">Please try again in a moment. If the problem continues, the website administrator can check the database connection.</p>
      <button className="btn btn-primary mt-6" onClick={reset}>Try again</button>
    </div>
  );
}
