'use client';
import { useEffect, useState } from 'react';
import { RESOURCES } from '@/lib/resources.js';
import { SETTINGS_GROUPS } from '@/lib/settingsForms.js';
import { api, errorMap, defaultsFor } from '@/lib/client.js';
import { can } from '@/lib/permissions.js';
import { FieldsForm } from './fields.jsx';
import { useMe, useToast } from '@/components/Toast.jsx';

const todayStr = () => new Date().toISOString().slice(0, 10);

export function ApprovalNotice() {
  const me = useMe();
  if (!me || can(me, 'publish')) return null;
  return <p className="rounded-lg border border-gold-300 bg-gold-50 px-3 py-2 text-sm text-gold-900">Your changes are sent to an administrator for approval before they appear on the website.</p>;
}

// Create / edit one record of any resource defined in lib/resources.js
export function RecordForm({ resource, id, onDone, onCancel }) {
  const cfg = RESOURCES[resource];
  const me = useMe();
  const toast = useToast();
  const [values, setValues] = useState(null);
  const [slug, setSlug] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let off = false;
    (async () => {
      if (id) {
        try {
          const { doc } = await api(`/api/admin/r/${resource}/${id}`);
          if (!off) { setValues(defaultsFor(cfg.fields, doc)); setSlug(doc.slug || ''); }
        } catch (e) { if (!off) setMsg(e.message); }
      } else {
        const v = defaultsFor(cfg.fields, cfg.defaults);
        for (const f of cfg.fields) if (f.type === 'date' && f.required && !v[f.name]) v[f.name] = todayStr();
        setValues(v);
      }
    })();
    return () => { off = true; };
  }, [resource, id, cfg]);

  const set = (k, v) => setValues((x) => ({ ...x, [k]: v }));
  const payload = () => Object.fromEntries(cfg.fields.filter((f) => f.type !== 'manage' && !f.hidden).map((f) => [f.name, values[f.name]]));

  const save = async (e) => {
    e?.preventDefault();
    setBusy(true); setMsg(''); setErrors({});
    try {
      const r = id
        ? await api(`/api/admin/r/${resource}/${id}`, { method: 'PUT', body: payload() })
        : await api(`/api/admin/r/${resource}`, { method: 'POST', body: payload() });
      toast(r.pending ? 'Submitted for administrator approval.' : `${cfg.label} saved.`, r.pending ? 'info' : 'success');
      onDone?.(r);
    } catch (err) {
      setMsg(err.message); setErrors(errorMap(err));
      document.getElementById('record-form-top')?.scrollIntoView({ block: 'nearest' });
    } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete this ${cfg.label.toLowerCase()}? ${can(me, 'publish') ? 'This can be undone from Version History.' : 'An administrator will be asked to approve the deletion.'}`)) return;
    setBusy(true);
    try {
      const r = await api(`/api/admin/r/${resource}/${id}`, { method: 'DELETE' });
      toast(r.pending ? 'Deletion submitted for approval.' : `${cfg.label} deleted.`, r.pending ? 'info' : 'success');
      onDone?.({ ...r, deleted: !r.pending });
    } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  };

  if (!values) return <div className="py-10 text-center text-sm text-slate-500">{msg || 'Loading…'}</div>;
  const view = cfg.publicPath && slug ? cfg.publicPath.replace('{slug}', slug) : cfg.single ? cfg.publicPath : null;
  return (
    <form onSubmit={save} className="space-y-5" noValidate>
      <div id="record-form-top" />
      <ApprovalNotice />
      {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{msg}</p>}
      <FieldsForm fields={cfg.fields} values={values} onChange={set} errors={errors} />
      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white/95 px-1 py-3 backdrop-blur">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : can(me, 'publish') || !cfg.workflow ? 'Save' : 'Submit for approval'}</button>
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
        {id && !cfg.single && <button type="button" className="btn btn-ghost ml-auto text-red-600" onClick={remove} disabled={busy}>Delete</button>}
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-slate-500">
        {view && <a className="link" href={view} target="_blank" rel="noopener noreferrer">View on website ↗</a>}
        {id && can(me, 'versions') && <a className="link" href={`/admin/versions?resource=${resource}&docId=${id}`} target="_blank" rel="noopener noreferrer">Version history ↗</a>}
      </div>
    </form>
  );
}

// One group of site settings (contact, navigation, footer, SEO, …)
export function SettingsForm({ group, onDone }) {
  const g = SETTINGS_GROUPS[group];
  const toast = useToast();
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState(null);

  useEffect(() => {
    api(`/api/admin/settings/${group}`).then((r) => setValues(defaultsFor(g.fields, r.values))).catch((e) => setMsg(e.message));
  }, [group, g]);
  const set = (k, v) => setValues((x) => ({ ...x, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(''); setErrors({});
    try {
      const body = Object.fromEntries(g.fields.map((f) => [f.name, values[f.name]]));
      const r = await api(`/api/admin/settings/${group}`, { method: 'PUT', body });
      setValues(defaultsFor(g.fields, r.values));
      toast(`${g.label} saved.`);
      onDone?.(r);
    } catch (err) { setMsg(err.message); setErrors(errorMap(err)); } finally { setBusy(false); }
  };
  const runTest = async () => {
    setTest({ loading: true });
    try { setTest(await api('/api/admin/facebook', { method: 'POST' })); } catch (err) { setTest({ status: 'error', message: err.message }); }
  };

  if (!values) return <div className="py-10 text-center text-sm text-slate-500">{msg || 'Loading…'}</div>;
  return (
    <form onSubmit={save} className="space-y-5" noValidate>
      {g.help && <p className="text-sm text-slate-600">{g.help}</p>}
      {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{msg}</p>}
      {group === 'facebook' && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Token: <b>{values.hasToken ? 'saved (hidden)' : 'not set'}</b> · Last status: <b>{values.lastStatus}</b>{values.lastError ? ` — ${values.lastError}` : ''}
        </p>
      )}
      <FieldsForm fields={g.fields} values={values} onChange={set} errors={errors} />
      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white/95 py-3 backdrop-blur">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        {group === 'facebook' && <button type="button" className="btn btn-outline" onClick={runTest} disabled={test?.loading}>{test?.loading ? 'Testing…' : 'Save, then test connection'}</button>}
      </div>
      {test && !test.loading && <p className={`rounded-lg px-3 py-2 text-sm ${test.status === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{test.status === 'ok' ? `Connected — ${test.count} post(s) fetched.` : `${test.status}: ${test.message}`}</p>}
    </form>
  );
}
