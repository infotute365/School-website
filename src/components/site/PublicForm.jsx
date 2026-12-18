'use client';
import { useEffect, useRef, useState } from 'react';
import { api, errorMap } from '@/lib/client.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL = /^[0-9+()\-\s]{6,20}$/;

function validate(fields, v) {
  const e = {};
  for (const f of fields) {
    const val = String(v[f.name] ?? '').trim();
    if (f.required && !val) e[f.name] = `${f.label} is required.`;
    else if (val && f.type === 'email' && !EMAIL.test(val)) e[f.name] = 'Enter a valid email address.';
    else if (val && f.type === 'tel' && !TEL.test(val)) e[f.name] = 'Enter a valid phone number (digits, +, spaces).';
  }
  return e;
}

// Generic public form: validation, honeypot, self-hosted CAPTCHA, success callback.
export function PublicForm({ fields, endpoint, submitLabel = 'Submit', onSuccess }) {
  const [v, setV] = useState({});
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [cap, setCap] = useState(null);
  const [answer, setAnswer] = useState('');
  const t0 = useRef(Date.now());

  const loadCaptcha = () => api('/api/public/captcha').then(setCap).catch(() => setMsg('Could not load the security question. Please refresh the page.'));
  useEffect(() => { loadCaptcha(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setMsg('');
    const errs = validate(fields, v);
    if (!answer.trim()) errs.captcha = 'Please answer the security question.';
    setErrors(errs);
    if (Object.keys(errs).length) { document.querySelector('[data-field-error]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    setBusy(true);
    try {
      const r = await api(endpoint, { method: 'POST', body: { ...v, captchaToken: cap?.token, captchaAnswer: answer, website: e.target.website.value, t: t0.current } });
      onSuccess(r);
    } catch (err) {
      setMsg(err.message); setErrors(errorMap(err));
      setAnswer(''); loadCaptcha();
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{msg}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const wide = f.type === 'textarea' || f.name === 'address';
          const err = errors[f.name];
          const common = { id: `pf-${f.name}`, name: f.name, className: 'input', value: v[f.name] ?? '', onChange: (e) => setV({ ...v, [f.name]: e.target.value }), 'aria-invalid': !!err, 'aria-describedby': err ? `pf-${f.name}-e` : undefined, maxLength: f.max, required: f.required };
          return (
            <div key={f.name} className={wide ? 'sm:col-span-2' : ''}>
              <label htmlFor={common.id} className="label">{f.label}{f.required && <span className="text-red-500" aria-hidden> *</span>}</label>
              {f.type === 'textarea' ? <textarea rows={f.rows || 3} {...common} />
                : f.type === 'select' ? <select {...common}><option value="">Select…</option>{f.options.map(([val, l]) => <option key={val} value={val}>{l}</option>)}</select>
                  : <input type={f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text'} max={f.type === 'date' ? new Date().toISOString().slice(0, 10) : undefined} autoComplete={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'off'} {...common} />}
              {err && <p id={`pf-${f.name}-e`} data-field-error className="mt-1 text-xs font-medium text-red-600">{err}</p>}
            </div>
          );
        })}
      </div>
      {/* honeypot: real visitors never see or fill this */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label></div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <label htmlFor="pf-captcha" className="label">Security question: {cap ? cap.question : 'loading…'} <span className="text-red-500" aria-hidden>*</span></label>
        <div className="flex gap-2"><input id="pf-captcha" inputMode="numeric" className="input max-w-[8rem]" value={answer} onChange={(e) => setAnswer(e.target.value)} autoComplete="off" /><button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAnswer(''); loadCaptcha(); }}>↻ New question</button></div>
        {errors.captcha && <p data-field-error className="mt-1 text-xs font-medium text-red-600">{errors.captcha}</p>}
      </div>
      <button className="btn btn-primary w-full sm:w-auto" disabled={busy}>{busy ? 'Sending…' : submitLabel}</button>
    </form>
  );
}
