'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client.js';
import { useMe } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';

export function useFetch(url, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const load = useCallback(async () => {
    if (!url) return;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try { setState({ loading: false, data: await api(url), error: '' }); } catch (e) { setState({ loading: false, data: null, error: e.message }); }
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: load };
}

export function PageTitle({ title, children, sub }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-display text-3xl font-bold text-navy-900">{title}</h1>{sub && <p className="mt-1 text-slate-600">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export const Card = ({ children, className = '' }) => <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>;
export const ErrorBox = ({ children }) => children ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{children}</p> : null;

export function NoAccess() {
  return <Card><p className="font-semibold text-navy-900">You don’t have access to this section.</p><p className="mt-1 text-sm text-slate-600">Ask a Super Admin to update your role if you need it.</p></Card>;
}

export function Guard({ perm, children }) {
  const me = useMe();
  return can(me, perm) ? children : <NoAccess />;
}
