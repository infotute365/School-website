'use client';
import { useEffect, useRef, useState } from 'react';
import { api, errorMap } from '@/lib/client.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL = /^[0-9+()\-\s]{6,20}$/;
const normMobile = (v) => String(v).replace(/[\s\-()]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');

function validate(fields, v) {
  const e = {};
  for (const f of fields) {
    if (!f.name) continue; // section heading
    if (f.type === 'checkbox') { if (f.required && !v[f.name]) e[f.name] = 'Please tick the declaration to continue.'; continue; }
    if (f.type === 'file') {
      const file = v[f.name];
      if (f.required && !file) e[f.name] = `${f.label.split(' (')[0]} is required.`;
      else if (file && file.size > 5 * 1024 * 1024) e[f.name] = 'The file is larger than 5 MB.';
      continue;
    }
    const val = String(v[f.name] ?? '').trim();
    if (f.required && !val) e[f.name] = `${f.label} is required.`;
    else if (val && f.type === 'email' && !EMAIL.test(val)) e[f.name] = 'Enter a valid email address.';
    else if (val && f.type === 'tel' && !TEL.test(val)) e[f.name] = 'Enter a valid phone number (digits, +, spaces).';
    else if (val && f.type === 'mobile' && !/^[6-9]\d{9}$/.test(normMobile(val))) e[f.name] = 'Enter a valid 10-digit Indian mobile number.';
  }
  return e;
}

// Generic public form: validation, honeypot, self-hosted CAPTCHA, success callback.
export function PublicForm({ fields, endpoint, submitLabel = 'Submit', onSuccess, wideSubmit = false, footnote, extra, initialValues }) {
  const [v, setV] = useState(initialValues || {});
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
      const meta = { ...extra, captchaToken: cap?.token, captchaAnswer: answer, website: e.target.website.value, elapsed: Date.now() - t0.current };
      let r;
      if (fields.some((f) => f.type === 'file')) {
        const form = new FormData();
        for (const [k, x] of Object.entries({ ...v, ...meta })) if (x !== undefined && x !== null) form.append(k, x instanceof File ? x : String(x));
        r = await api(endpoint, { method: 'POST', form });
      } else r = await api(endpoint, { method: 'POST', body: { ...v, ...extra, captchaToken: cap?.token, captchaAnswer: answer, website: e.target.website.value, elapsed: Date.now() - t0.current } });
      onSuccess(r);
    } catch (err) {
      setMsg(err.message); setErrors(errorMap(err));
      setAnswer(''); loadCaptcha();
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{msg}</p>}
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        {fields.map((f, i) => {
          if (f.section) return <h3 key={f.section} className={`border-b border-slate-200 pb-2 font-display text-lg font-bold text-navy-900 sm:col-span-2 ${i ? 'mt-3' : ''}`}>{f.section}</h3>;
          const wide = f.wide ?? (f.type === 'textarea' || f.name === 'address');
          const err = errors[f.name];
          const id = `pf-${f.name}`;
          const common = { id, name: f.name, className: 'input', placeholder: f.placeholder, 'aria-invalid': !!err, 'aria-describedby': err ? `${id}-e` : f.hint ? `${id}-h` : undefined, maxLength: f.max, required: f.required };
          const val = v[f.name] ?? '';
          const set = (x) => setV({ ...v, [f.name]: x });
          return (
            <div key={f.name} className={wide ? 'sm:col-span-2' : ''}>
              {f.type === 'checkbox' ? (
                <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
                  <input type="checkbox" id={id} name={f.name} checked={!!v[f.name]} onChange={(e) => set(e.target.checked)} aria-invalid={!!err} className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-navy-800" />
                  <span>{f.label}{f.required && <span className="text-red-500" aria-hidden> *</span>}</span>
                </label>
              ) : (
                <>
                  <label htmlFor={id} className="label">{f.label}{f.required && <span className="text-red-500" aria-hidden> *</span>}</label>
                  {f.type === 'file' ? <input type="file" id={id} name={f.name} accept={f.accept} className="input file:mr-3 file:rounded-md file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-sm file:font-semibold file:text-navy-800" aria-invalid={!!err} onChange={(e) => set(e.target.files?.[0] || null)} />
                    : f.type === 'textarea' ? <textarea rows={f.rows || 3} {...common} value={val} onChange={(e) => set(e.target.value)} />
                    : f.type === 'select' ? <select {...common} value={val} onChange={(e) => set(e.target.value)}><option value="">{f.placeholder || 'Select…'}</option>{f.options.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>
                      : f.type === 'mobile' ? <input type="tel" inputMode="numeric" autoComplete="tel" {...common} maxLength={15} value={val} onChange={(e) => set(e.target.value.replace(/[^0-9+\s-]/g, ''))} />
                        : <input type={f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text'} max={f.type === 'date' ? new Date().toISOString().slice(0, 10) : undefined} autoComplete={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'off'} {...common} value={val} onChange={(e) => set(e.target.value)} />}
                </>
              )}
              {f.hint && !err && <p id={`${id}-h`} className="mt-1 text-xs text-slate-500">{f.hint}</p>}
              {err && <p id={`${id}-e`} data-field-error className="mt-1 text-xs font-medium text-red-600">{err}</p>}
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
      <button className={`btn btn-primary ${wideSubmit ? 'w-full py-3 text-base' : 'w-full sm:w-auto'}`} disabled={busy}>{busy ? 'Sending…' : submitLabel}</button>
      {footnote && <p className="text-center text-xs text-slate-500">{footnote}</p>}
    </form>
  );
}
