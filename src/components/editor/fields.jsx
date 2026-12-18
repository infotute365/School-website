'use client';
// Generic form controls driven by the field definitions in lib/resources.js, lib/sections.js, lib/settingsForms.js
import { useEffect, useRef, useState } from 'react';
import { uploadFiles, defaultsFor } from '@/lib/client.js';
import { cn, thumbOf, toInputDate, isSafeUrl } from '@/lib/utils.js';

const opt = (o) => (Array.isArray(o) ? o : [o, o]);

export function FieldsForm({ fields, values = {}, onChange, errors = {}, path = '', onManage, disabled }) {
  const visible = fields.filter((f) => !f.showIf || Object.entries(f.showIf).every(([k, v]) => values[k] === v));
  return (
    <div className="space-y-4">
      {visible.map((f) => (
        <Field key={f.name} field={f} value={values[f.name]} onChange={(v) => onChange(f.name, v)} errors={errors} path={path ? `${path}.${f.name}` : f.name} onManage={onManage} disabled={disabled} />
      ))}
    </div>
  );
}

function Field({ field: f, value, onChange, errors, path, onManage, disabled }) {
  const error = errors[path];
  const id = `f-${path}`;
  if (f.type === 'checkbox') {
    return (
      <div>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} disabled={disabled} className="h-4 w-4 rounded border-slate-300 text-navy-700 focus:ring-navy-300" />
          {f.label}
        </label>
        {f.help && <p className="mt-1 pl-6 text-xs text-slate-500">{f.help}</p>}
        {error && <p className="mt-1 pl-6 text-xs text-red-600">{error}</p>}
      </div>
    );
  }
  if (f.type === 'manage') {
    return <button type="button" className="btn btn-outline w-full" onClick={() => onManage?.(f)}>{f.buttonLabel || 'Manage'}</button>;
  }
  return (
    <div>
      <label htmlFor={id} className="label">{f.label}{f.required && <span className="text-red-500"> *</span>}</label>
      <Control f={f} id={id} value={value} onChange={onChange} errors={errors} path={path} onManage={onManage} disabled={disabled} />
      {f.help && <p className="mt-1 text-xs text-slate-500">{f.help}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

function Control({ f, id, value, onChange, errors, path, onManage, disabled }) {
  switch (f.type) {
    case 'textarea':
      return <textarea id={id} className="input" rows={f.rows || 4} value={value ?? ''} maxLength={f.max} onChange={(e) => onChange(e.target.value)} disabled={disabled} />;
    case 'select':
      return (
        <select id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
          {!f.required && <option value="">— none —</option>}
          {(f.options || []).map(opt).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      );
    case 'date':
      return <input id={id} type="date" className="input" value={toInputDate(value)} onChange={(e) => onChange(e.target.value)} disabled={disabled} />;
    case 'number':
      return <input id={id} type="number" className="input" value={value ?? ''} min={f.min} max={f.max} step={f.step || 1} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} disabled={disabled} />;
    case 'color':
      return (
        <div className="flex items-center gap-3">
          <input id={id} type="color" className="h-10 w-14 cursor-pointer rounded border border-slate-300" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#ffffff'} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
          <code className="text-xs text-slate-500">{value || '#ffffff'}</code>
        </div>
      );
    case 'richtext':
      return <RichTextEditor value={value || ''} onChange={onChange} />;
    case 'image':
      return <ImageField value={value} onChange={onChange} />;
    case 'images':
      return <ImagesField value={value} onChange={onChange} />;
    case 'file':
      return <FileField value={value} onChange={onChange} />;
    case 'list':
      return <ListField f={f} value={value} onChange={onChange} errors={errors} path={path} onManage={onManage} />;
    case 'secret':
      return <input id={id} type="password" autoComplete="new-password" className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" disabled={disabled} />;
    default:
      return <input id={id} type={{ email: 'email', tel: 'tel', url: 'text' }[f.type] || 'text'} inputMode={f.type === 'url' ? 'url' : undefined} className="input" value={value ?? ''} maxLength={f.max} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder={f.type === 'url' ? 'https://… or /page' : undefined} />;
  }
}

// ------------------------------------------------------------------ uploads
function useUpload(kind) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (files) => {
    setBusy(true); setError('');
    try {
      const r = await uploadFiles(files, kind);
      if (r.failures?.length) setError(r.failures.map((x) => `${x.name}: ${x.error}`).join(' '));
      return r.files;
    } catch (e) {
      setError(e.message);
      return [];
    } finally { setBusy(false); }
  };
  return { busy, error, run };
}

function ImageField({ value, onChange }) {
  const { busy, error, run } = useUpload('image');
  const [link, setLink] = useState(false);
  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const out = await run(files.slice(0, 1));
    if (out[0]) onChange(out[0].url);
  };
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-start gap-3">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white text-xs text-slate-400">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={thumbOf(value)} alt="" className="h-full w-full object-cover" /> : 'No image'}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className={cn('btn btn-outline btn-sm cursor-pointer', busy && 'pointer-events-none opacity-60')}>
            {busy ? 'Uploading…' : value ? 'Replace' : 'Upload image'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={pick} />
          </label>
          {value && <button type="button" className="btn btn-ghost btn-sm text-red-600" onClick={() => onChange('')}>Remove</button>}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLink(!link)}>Use link</button>
        </div>
      </div>
      {link && <input className="input mt-2" placeholder="https://example.com/photo.jpg" defaultValue={value?.startsWith('http') ? value : ''} onBlur={(e) => e.target.value && onChange(e.target.value.trim())} />}
      {error && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

function ImagesField({ value, onChange }) {
  const list = Array.isArray(value) ? value : [];
  const { busy, error, run } = useUpload('image');
  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const out = await run(files);
    if (out.length) onChange([...list, ...out.map((o) => o.url)]);
  };
  const move = (i, d) => { const a = [...list]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {list.map((u, i) => (
          <li key={u + i} className="group relative aspect-square overflow-hidden rounded-md border border-slate-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbOf(u)} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 p-0.5 text-white opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
              <button type="button" onClick={() => move(i, -1)} className="px-1.5" aria-label="Move earlier">‹</button>
              <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} className="px-1.5" aria-label="Remove">✕</button>
              <button type="button" onClick={() => move(i, 1)} className="px-1.5" aria-label="Move later">›</button>
            </div>
          </li>
        ))}
      </ul>
      <label className={cn('btn btn-outline btn-sm mt-3 cursor-pointer', busy && 'pointer-events-none opacity-60')}>
        {busy ? 'Uploading…' : `+ Add photos${list.length ? ` (${list.length} so far)` : ''}`}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={pick} />
      </label>
      {error && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

function FileField({ value, onChange }) {
  const { busy, error, run } = useUpload('document');
  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const out = await run([f]);
    if (out[0]) onChange(out[0].url);
  };
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        {value ? <a href={value} target="_blank" rel="noopener noreferrer" className="link text-sm">📄 View current PDF</a> : <span className="text-sm text-slate-500">No file attached</span>}
        <label className={cn('btn btn-outline btn-sm cursor-pointer', busy && 'pointer-events-none opacity-60')}>
          {busy ? 'Uploading…' : value ? 'Replace PDF' : 'Upload PDF'}
          <input type="file" accept="application/pdf" className="sr-only" onChange={pick} />
        </label>
        {value && <button type="button" className="btn btn-ghost btn-sm text-red-600" onClick={() => onChange('')}>Remove</button>}
      </div>
      {error && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ repeatable lists
function ListField({ f, value, onChange, errors, path, onManage }) {
  const list = Array.isArray(value) ? value : [];
  const [open, setOpen] = useState(() => (list.length <= 2 ? 0 : -1));
  const set = (i, k, v) => onChange(list.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));
  const move = (i, d) => { const a = [...list]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); setOpen(j); };
  const add = () => { onChange([...list, defaultsFor(f.of)]); setOpen(list.length); };
  return (
    <div className="space-y-2">
      {list.map((item, i) => {
        const isOpen = open === i;
        const title = (f.itemLabel && item?.[f.itemLabel]) || `Item ${i + 1}`;
        return (
          <div key={i} className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center gap-1 px-2 py-1.5">
              <button type="button" className="flex-1 truncate px-1 text-left text-sm font-semibold text-navy-800" onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen}>
                <span className="mr-1 inline-block w-3 text-slate-400">{isOpen ? '▾' : '▸'}</span>{String(title).slice(0, 50)}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} aria-label="Move up" disabled={i === 0}>↑</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} aria-label="Move down" disabled={i === list.length - 1}>↓</button>
              <button type="button" className="btn btn-ghost btn-sm text-red-600" onClick={() => { onChange(list.filter((_, k) => k !== i)); setOpen(-1); }} aria-label="Remove">✕</button>
            </div>
            {isOpen && (
              <div className="border-t border-slate-100 p-3">
                <FieldsForm fields={f.of} values={item} onChange={(k, v) => set(i, k, v)} errors={errors} path={`${path}[${i}]`} onManage={onManage} />
              </div>
            )}
          </div>
        );
      })}
      <button type="button" className="btn btn-outline btn-sm" onClick={add}>+ Add {f.itemNoun || 'item'}</button>
    </div>
  );
}

// ------------------------------------------------------------------ rich-text editor (contentEditable; output is sanitised on the server)
const TB = [
  ['B', 'bold', null, 'Bold', 'font-bold'], ['I', 'italic', null, 'Italic', 'italic'], ['U', 'underline', null, 'Underline', 'underline'],
  ['H2', 'formatBlock', 'H2', 'Heading', ''], ['H3', 'formatBlock', 'H3', 'Sub-heading', ''], ['¶', 'formatBlock', 'P', 'Paragraph', ''],
  ['•', 'insertUnorderedList', null, 'Bulleted list', ''], ['1.', 'insertOrderedList', null, 'Numbered list', ''], ['❝', 'formatBlock', 'BLOCKQUOTE', 'Quote', ''],
  ['⇤', 'justifyLeft', null, 'Align left', ''], ['↔', 'justifyCenter', null, 'Align centre', ''], ['⇥', 'justifyRight', null, 'Align right', ''],
];

export function RichTextEditor({ value, onChange }) {
  const ref = useRef(null);
  const last = useRef(undefined);
  const { busy, error, run } = useUpload('image');

  useEffect(() => {
    if (ref.current && value !== last.current) { ref.current.innerHTML = value || ''; last.current = value; }
  }, [value]);

  const emit = () => {
    const html = ref.current.innerHTML;
    const out = html === '<br>' || html === '<p><br></p>' ? '' : html;
    last.current = out;
    onChange(out);
  };
  const cmd = (c, arg) => {
    ref.current.focus();
    try { document.execCommand('styleWithCSS', false, true); } catch { /* ignore */ }
    document.execCommand(c, false, arg);
    emit();
  };
  const link = () => {
    const url = window.prompt('Link address (https://…, mailto:…, tel:… or /page)');
    if (!url) return;
    if (!isSafeUrl(url)) { window.alert('That link is not allowed. It must start with http://, https://, mailto:, tel: or /'); return; }
    cmd('createLink', url.trim());
  };
  const image = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const out = await run([f]);
    if (out[0]) cmd('insertImage', out[0].url);
  };
  const keep = (e) => e.preventDefault(); // keep the text selection when clicking toolbar buttons

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-navy-500 focus-within:ring-2 focus-within:ring-navy-200">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 p-1" role="toolbar" aria-label="Text formatting">
        {TB.map(([label, c, arg, title, cls]) => (
          <button key={title} type="button" title={title} aria-label={title} onMouseDown={keep} onClick={() => cmd(c, arg)} className={cn('h-8 min-w-8 rounded px-1.5 text-sm text-slate-700 hover:bg-white hover:shadow-sm', cls)}>{label}</button>
        ))}
        <button type="button" title="Insert link" aria-label="Insert link" onMouseDown={keep} onClick={link} className="h-8 rounded px-2 text-sm hover:bg-white hover:shadow-sm">🔗</button>
        <button type="button" title="Remove link" aria-label="Remove link" onMouseDown={keep} onClick={() => cmd('unlink')} className="h-8 rounded px-2 text-sm hover:bg-white hover:shadow-sm">⛓‍💥</button>
        <label title="Insert image" className="flex h-8 cursor-pointer items-center rounded px-2 text-sm hover:bg-white hover:shadow-sm">{busy ? '…' : '🖼'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={image} /></label>
        <button type="button" title="Clear formatting" aria-label="Clear formatting" onMouseDown={keep} onClick={() => cmd('removeFormat')} className="h-8 rounded px-2 text-sm hover:bg-white hover:shadow-sm">⌫</button>
      </div>
      <div
        ref={ref}
        className="rte-surface prose-school min-h-[160px] max-h-[420px] overflow-y-auto px-3 py-2"
        contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Rich text"
        data-placeholder="Start typing…"
        onInput={emit}
        onBlur={emit}
        onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }}
      />
      {error && <p className="border-t border-slate-100 px-3 py-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
