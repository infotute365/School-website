'use client';
// Generic form controls driven by the field definitions in lib/resources.js, lib/sections.js, lib/settingsForms.js
import { useEffect, useRef, useState } from 'react';
import { uploadFiles, defaultsFor, api } from '@/lib/client.js';
import { parseRoles } from '@/lib/alumniRoles.js';
import { Img } from '@/components/ui.jsx';
import { cn, thumbOf, toInputDate, toInputDateTime, isSafeUrl } from '@/lib/utils.js';
import { splitFocus, withFocus, FRAMES, frameInfo } from '@/lib/imageFocus.js';

const opt = (o) => (Array.isArray(o) ? o : [o, o]);

export function FieldsForm({ fields, values = {}, onChange, errors = {}, path = '', onManage, disabled }) {
  const visible = fields.filter((f) => !f.hidden && (!f.showIf || Object.entries(f.showIf).every(([k, v]) => (Array.isArray(v) ? v.includes(values[k]) : values[k] === v))));
  return (
    <div className="space-y-4">
      {visible.map((f) => (
        <Field key={f.name} field={f} value={values[f.name]} onChange={(v) => onChange(f.name, v)} errors={errors} path={path ? `${path}.${f.name}` : f.name} onManage={onManage} disabled={disabled} values={values} />
      ))}
    </div>
  );
}

function Field({ field: f, value, onChange, errors, path, onManage, disabled, values }) {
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
  if (f.type === 'note') return <p className="mt-2 border-t border-slate-200 pt-3 text-xs font-bold uppercase tracking-wide text-slate-500">{f.label}</p>;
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
    case 'datetime':
      return <input id={id} type="datetime-local" className="input" value={toInputDateTime(value)} onChange={(e) => onChange(e.target.value)} disabled={disabled} />;
    case 'number':
      return <input id={id} type="number" className="input" value={value ?? ''} min={f.min} max={f.max} step={f.step || 1} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} disabled={disabled} />;
    case 'color':
      return (
        <div className="flex items-center gap-3">
          <input id={id} type="color" className="h-10 w-14 cursor-pointer rounded border border-slate-300" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#ffffff'} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
          <code className="text-xs text-slate-500">{value || '#ffffff'}</code>
        </div>
      );
    case 'rolepick':
      return <RolePick id={id} value={value} onChange={onChange} disabled={disabled} />;
    case 'richtext':
      return <RichTextEditor value={value || ''} onChange={onChange} />;
    case 'image':
      return <ImageField value={value} onChange={onChange} noAdjust={f.noAdjust} noFrame={f.noFrame} minWidth={f.minWidth} />;
    case 'images':
      return <ImagesField value={value} onChange={onChange} />;
    case 'file':
      return <FileField value={value} onChange={onChange} office={f.accept === 'doc'} />;
    case 'list':
      return <ListField f={f} value={value} onChange={onChange} errors={errors} path={path} onManage={onManage} />;
    case 'table':
      return <TableField value={value} onChange={onChange} />;
    case 'rawhtml':
      return <textarea id={id} className="input font-mono text-xs" rows={10} spellCheck={false} value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder="<div>…</div>" />;
    case 'secret':
      return <input id={id} type="password" autoComplete="new-password" className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" disabled={disabled} />;
    default:
      return <input id={id} type={{ email: 'email', tel: 'tel', url: 'text' }[f.type] || 'text'} inputMode={f.type === 'url' ? 'url' : undefined} className="input" value={value ?? ''} maxLength={f.max} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder={f.type === 'url' ? 'https://… or /page' : undefined} />;
  }
}

function RolePick({ id, value, onChange, disabled }) {
  const [roles, setRoles] = useState(null);
  useEffect(() => { api('/api/admin/alumni-roles').then((r) => setRoles(r.roles)).catch(() => setRoles(parseRoles())); }, []);
  const list = roles || [];
  return (
    <select id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
      <option value="">— no role (ordinary alumnus) —</option>
      {value && !list.includes(value) && <option value={value}>{value}</option>}
      {list.map((r) => <option key={r} value={r}>{r}</option>)}
    </select>
  );
}

const SHAPES = [['Round avatar', 'h-16 w-16 rounded-full'], ['Square', 'h-16 w-16 rounded-lg'], ['Portrait', 'h-20 w-14 rounded-lg'], ['Card 3:2', 'h-16 w-24 rounded-lg'], ['Wide banner', 'h-16 w-40 rounded-lg']];

/**
 * Focus + zoom editor for one image. Controlled: `url` may carry "#f=x,y,zoom"; onChange(newUrl) gets the URL with the new focus.
 * Used by every image field (admin and on-page editor) and by gallery photo tiles.
 */
export function AdjustPanel({ url, onChange, minWidth = 600, onClose, noFrame = false }) {
  const { src, focus } = splitFocus(url || '');
  const f = focus || { x: 50, y: 50, zoom: 100, frame: '', force: false };
  const fi = frameInfo(f.frame);
  const custom = /^c\d+x\d+$/.test(f.frame) ? f.frame.slice(1).split('x') : null;
  const [size, setSize] = useState(null);
  const set = (patch) => onChange(withFocus(src, { ...f, ...patch }));
  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    set({ x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) });
  };
  const pos = `${f.x}% ${f.y}%`;
  const crop = { objectPosition: pos, transform: `scale(${f.zoom / 100})`, transformOrigin: pos };
  const full = thumbOf(src); // 480px thumbnail is enough for choosing the point
  return (
    <div className="mt-3 rounded-xl border border-slate-300 bg-white p-3" role="group" aria-label="Adjust image">
      <p className="mb-1 text-xs font-semibold text-slate-700">1. Click the important part of the photo</p>
      <div className="relative cursor-crosshair overflow-hidden rounded-lg border border-slate-300 bg-slate-100" onClick={pick}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="block max-h-60 w-full object-contain" draggable={false} onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} />
        <span className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_#14397a,0_0_8px_#000a]" style={{ left: `${f.x}%`, top: `${f.y}%` }} />
      </div>
      {size && size[0] < minWidth && <p className="mt-2 rounded-md bg-amber-50 p-2 text-xs text-amber-800" role="status">⚠ This photo is small ({size[0]} × {size[1]} px) and may look blurry. Use one at least {minWidth} px wide.</p>}
      <p className="mb-1 mt-3 text-xs font-semibold text-slate-700">2. Zoom: {f.zoom}%</p>
      <input type="range" min="100" max="200" step="5" value={f.zoom} onChange={(e) => set({ zoom: Number(e.target.value) })} className="w-full" aria-label="Zoom" />
      {!noFrame && (
        <>
          <p className="mb-1 mt-3 text-xs font-semibold text-slate-700">3. Choose the frame this image is shown in</p>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Image frame">
            {Object.entries(FRAMES).map(([id, fr]) => {
              const on = (f.frame || 'auto') === id;
              return <button key={id} type="button" role="radio" aria-checked={on} onClick={() => set({ frame: id === 'auto' ? '' : id, force: id === 'auto' ? false : f.force })} className={cn('rounded-lg border px-2.5 py-1.5 text-xs font-semibold', on ? 'border-navy-700 bg-navy-50 text-navy-900 ring-2 ring-navy-200' : 'border-slate-300 bg-white text-slate-700 hover:border-navy-300')}>{fr.label}</button>;
            })}
            <button type="button" role="radio" aria-checked={!!custom} onClick={() => set({ frame: 'c4x5' })} className={cn('rounded-lg border px-2.5 py-1.5 text-xs font-semibold', custom ? 'border-navy-700 bg-navy-50 text-navy-900 ring-2 ring-navy-200' : 'border-slate-300 bg-white text-slate-700 hover:border-navy-300')}>Custom ratio</button>
          </div>
          {custom && (
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-600">Width <input type="number" min="1" max="20" className="input !w-16 !py-1" value={custom[0]} onChange={(e) => set({ frame: `c${e.target.value || 1}x${custom[1]}` })} aria-label="Frame width" /> : Height <input type="number" min="1" max="20" className="input !w-16 !py-1" value={custom[1]} onChange={(e) => set({ frame: `c${custom[0]}x${e.target.value || 1}` })} aria-label="Frame height" /></p>
          )}
          {fi && (
            <>
              <div className="mt-3 flex items-center justify-center rounded-lg bg-navy-950/90 p-3">
                <div className="max-h-48 w-40 overflow-hidden border-2 border-dashed border-white/80" style={{ aspectRatio: fi.ratio, borderRadius: fi.round ? '9999px' : 8 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={full} alt="" className="h-full w-full object-cover" style={crop} draggable={false} />
                </div>
              </div>
              <label className="mt-2 flex items-start gap-2 text-xs text-slate-700"><input type="checkbox" className="mt-0.5" checked={!!f.force} onChange={(e) => set({ force: e.target.checked })} /> <span><b>Use this frame everywhere</b> this image appears. Unticked, the frame is used on the image&apos;s own page (profile, article, banner) and fixed-shape cards keep their layout with your focus and zoom.</span></label>
            </>
          )}
        </>
      )}
      <p className="mb-1 mt-3 text-xs font-semibold text-slate-700">{noFrame ? '3' : '4'}. How it will look where it is shown</p>
      <div className="flex flex-wrap items-end gap-3">
        {SHAPES.map(([label, cls]) => (
          <figure key={label} className="text-center">
            <div className={cn('overflow-hidden border border-slate-300 bg-slate-100', cls)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={full} alt="" className="h-full w-full object-cover" style={crop} draggable={false} />
            </div>
            <figcaption className="mt-1 text-[10px] text-slate-500">{label}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange(src)}>Reset to centre</button>
        {onClose && <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>Done</button>}
      </div>
    </div>
  );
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

function ImageField({ value, onChange, noAdjust, noFrame, minWidth }) {
  const { busy, error, run } = useUpload('image');
  const [link, setLink] = useState(false);
  const [adj, setAdj] = useState(false);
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
          {value ? <Img src={value} thumb alt="" className="h-full w-full object-cover" /> : 'No image'}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className={cn('btn btn-outline btn-sm cursor-pointer', busy && 'pointer-events-none opacity-60')}>
            {busy ? 'Uploading…' : value ? 'Replace' : 'Upload image'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={pick} />
          </label>
          {value && !noAdjust && <button type="button" className={cn('btn btn-sm', adj ? 'btn-primary' : 'btn-outline')} onClick={() => setAdj(!adj)} aria-expanded={adj}>Adjust{splitFocus(value).focus ? ' ✓' : ''}</button>}
          {value && <button type="button" className="btn btn-ghost btn-sm text-red-600" onClick={() => { onChange(''); setAdj(false); }}>Remove</button>}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLink(!link)}>Use link</button>
        </div>
      </div>
 {adj && value && <AdjustPanel url={value} onChange={onChange} minWidth={minWidth} noFrame={noFrame} onClose={() => setAdj(false)} />}
      {link && <input className="input mt-2" placeholder="https://example.com/photo.jpg" defaultValue={value?.startsWith('http') ? value : ''} onBlur={(e) => e.target.value && onChange(e.target.value.trim())} />}
      {error && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

function ImagesField({ value, onChange }) {
  const list = Array.isArray(value) ? value : [];
  const [adjI, setAdjI] = useState(-1);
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
            <Img src={u} thumb alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 p-0.5 text-white opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
              <button type="button" onClick={() => move(i, -1)} className="px-1.5" aria-label="Move earlier">‹</button>
              <button type="button" onClick={() => setAdjI(adjI === i ? -1 : i)} className="px-1.5 text-xs font-semibold" aria-label="Adjust photo">{splitFocus(u).focus ? 'Adj ✓' : 'Adjust'}</button>
              <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} className="px-1.5" aria-label="Remove">✕</button>
              <button type="button" onClick={() => move(i, 1)} className="px-1.5" aria-label="Move later">›</button>
            </div>
          </li>
        ))}
      </ul>
      {adjI >= 0 && list[adjI] && <AdjustPanel noFrame url={list[adjI]} onChange={(nu) => onChange(list.map((x, k) => (k === adjI ? nu : x)))} onClose={() => setAdjI(-1)} />}
      <label className={cn('btn btn-outline btn-sm mt-3 cursor-pointer', busy && 'pointer-events-none opacity-60')}>
        {busy ? 'Uploading…' : `+ Add photos${list.length ? ` (${list.length} so far)` : ''}`}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={pick} />
      </label>
      {error && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

function FileField({ value, onChange, office }) {
  const { busy, error, run } = useUpload(office ? 'office' : 'document');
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
        {value ? <a href={value} target="_blank" rel="noopener noreferrer" className="link text-sm">📄 View current file</a> : <span className="text-sm text-slate-500">No file attached</span>}
        <label className={cn('btn btn-outline btn-sm cursor-pointer', busy && 'pointer-events-none opacity-60')}>
          {busy ? 'Uploading…' : value ? 'Replace file' : (office ? 'Upload PDF, Word or Excel' : 'Upload PDF')}
          <input type="file" accept={office ? 'application/pdf,.doc,.docx,.xls,.xlsx' : 'application/pdf'} className="sr-only" onChange={pick} />
        </label>
        {value && <button type="button" className="btn btn-ghost btn-sm text-red-600" onClick={() => onChange('')}>Remove</button>}
      </div>
      {error && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ table editor (grid; paste from Excel / Google Sheets)
const ALIGN_OPTS = [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']];
const TYPE_OPTS = [['text', 'Text'], ['currency', '₹ Amount'], ['badge', 'Badge pill'], ['dot', 'Colour dot + text']];

const cellText = (c) => (c && typeof c === 'object' ? c.t || '' : c ?? '');
const cellLink = (c) => (c && typeof c === 'object' && c.u ? c : null);

// Panel under the table to add / edit / remove the hyperlink of one cell.
function CellLinkPanel({ cell, label, onApply, onClose }) {
  const link = cellLink(cell);
  const [url, setUrl] = useState(link?.u || '');
  const [blank, setBlank] = useState(!!link?.n);
  const [pages, setPages] = useState(null);
  const { busy, error, run } = useUpload('document');
  useEffect(() => { api('/api/admin/pages').then((r) => setPages(r.items || [])).catch(() => setPages([])); }, []);
  const upload = async (e) => {
    const files = [...e.target.files]; e.target.value = '';
    const out = files.length ? await run(files.slice(0, 1)) : [];
    if (out[0]) { setUrl(out[0].url); setBlank(true); }
  };
  const apply = () => {
    const u = url.trim();
    if (!u) return onApply(cellText(cell));
    if (!isSafeUrl(u) || u.startsWith('//')) return;
    onApply({ t: cellText(cell), u, n: blank });
  };
  const bad = url.trim() && (!isSafeUrl(url) || url.trim().startsWith('//'));
  return (
    <div className="rounded-lg border border-navy-200 bg-navy-50/40 p-3 text-xs" role="group" aria-label="Cell link">
      <div className="mb-2 flex items-center justify-between"><b className="text-navy-900">🔗 Link for {label}</b><button type="button" className="text-slate-500" onClick={onClose} aria-label="Close">✕</button></div>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input className="input !py-1 text-xs" placeholder="https://…  or  /fee-structure  or  mailto:" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Link address" />
        <select className="input !py-1 text-xs" value="" onChange={(e) => e.target.value && setUrl(e.target.value)} aria-label="Choose a page of this website">
          <option value="">Choose a page…</option>
          {(pages || []).map((p) => <option key={p.slug} value={p.slug === 'home' ? '/' : `/${p.slug}`}>{p.title}</option>)}
          <option value="/notices">Notice board</option><option value="/events">Events</option><option value="/gallery">Gallery</option><option value="/academic-calendar">Academic calendar</option><option value="/admission-enquiry">Admission enquiry</option>
        </select>
        <label className={cn('btn btn-outline btn-sm cursor-pointer', busy && 'pointer-events-none opacity-60')}>{busy ? 'Uploading…' : 'Upload PDF'}<input type="file" accept="application/pdf" className="sr-only" onChange={upload} /></label>
      </div>
      {(bad || error) && <p className="mt-1 text-red-600">{bad ? 'The link must start with http://, https://, / , mailto: or tel:' : error}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={blank} onChange={(e) => setBlank(e.target.checked)} /> Open in a new tab</label>
        <button type="button" className="btn btn-primary btn-sm" onClick={apply} disabled={!!bad}>Apply</button>
        {link && <button type="button" className="btn btn-ghost btn-sm text-red-600" onClick={() => onApply(cellText(cell))}>Remove link</button>}
      </div>
    </div>
  );
}

function TableField({ value, onChange }) {
  const [linkAt, setLinkAt] = useState(null); // { r, c }
  const t = value && Array.isArray(value.headers) ? value : { headers: [], rows: [] };
  const cols = t.headers.length;
  const put = (headers, rows) => onChange({ headers, rows });
  const setHead = (i, k, v) => put(t.headers.map((h, x) => (x === i ? { ...h, [k]: v } : h)), t.rows);
  // typing keeps an existing link on the cell
  const setCell = (r, c, v) => put(t.headers, t.rows.map((row, y) => (y === r ? row.map((cell, x) => (x === c ? (cellLink(cell) ? { ...cell, t: v } : v) : cell)) : row)));
  const setCellRaw = (r, c, v) => put(t.headers, t.rows.map((row, y) => (y === r ? row.map((cell, x) => (x === c ? v : cell)) : row)));
  const addCol = () => put([...t.headers, { label: '', sub: '', align: 'left', type: 'text' }], t.rows.map((r) => [...r, '']));
  const delCol = (i) => cols > 1 && put(t.headers.filter((_, x) => x !== i), t.rows.map((r) => r.filter((_, x) => x !== i)));
  const addRow = () => put(t.headers, [...t.rows, Array(cols).fill('')]);
  const delRow = (i) => put(t.headers, t.rows.filter((_, y) => y !== i));
  const moveRow = (i, d) => { const a = [...t.rows]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; put(t.headers, a); };
  // Paste a block copied from a spreadsheet (tab / newline separated) starting at the focused cell.
  const paste = (e, r0, c0) => {
    const text = e.clipboardData.getData('text/plain');
    if (!/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const grid = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map((l) => l.split('\t'));
    const need = Math.min(12, Math.max(cols, c0 + Math.max(...grid.map((g) => g.length))));
    const headers = [...t.headers, ...Array(need - cols).fill(0).map(() => ({ label: '', sub: '', align: 'left', type: 'text' }))];
    const rows = t.rows.map((r) => [...r, ...Array(need - cols).fill('')]);
    grid.forEach((line, dy) => {
      const y = r0 + dy;
      while (rows.length <= y && rows.length < 300) rows.push(Array(need).fill(''));
      line.forEach((cell, dx) => { if (rows[y] && c0 + dx < need) rows[y][c0 + dx] = cell.trim().slice(0, 200); });
    });
    put(headers, rows);
  };
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">Set each column’s heading, alignment and cell style, then fill the cells. You can paste a block copied from Excel or Google Sheets into any cell.</p>
      <div className="max-h-[420px] overflow-auto rounded-lg border border-slate-200">
        <table className="min-w-full border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-slate-50">
            <tr>
              <th className="w-14 border-b border-slate-200 p-1" />
              {t.headers.map((h, i) => (
                <th key={i} className="min-w-[150px] border-b border-l border-slate-200 p-1.5 align-top font-normal">
                  <input className="input !py-1 text-xs font-semibold" placeholder="Heading" value={h.label} maxLength={80} onChange={(e) => setHead(i, 'label', e.target.value)} aria-label={`Column ${i + 1} heading`} />
                  <input className="input mt-1 !py-1 text-xs" placeholder="Small text under heading" value={h.sub} maxLength={60} onChange={(e) => setHead(i, 'sub', e.target.value)} aria-label={`Column ${i + 1} sub-heading`} />
                  <div className="mt-1 grid gap-1">
                    <select className="input !px-1 !py-1 text-xs" value={h.type} onChange={(e) => setHead(i, 'type', e.target.value)} aria-label="Cell style">{TYPE_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                    <select className="input !px-1 !py-1 text-xs" value={h.align} onChange={(e) => setHead(i, 'align', e.target.value)} aria-label="Alignment">{ALIGN_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                    <button type="button" className="btn btn-ghost btn-sm !py-0.5 text-red-600" onClick={() => delCol(i)} disabled={cols <= 1}>Remove column ✕</button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((row, r) => (
              <tr key={r}>
                <td className="whitespace-nowrap border-b border-slate-100 p-1 text-center">
                  <button type="button" className="px-1 text-slate-500 disabled:opacity-30" onClick={() => moveRow(r, -1)} disabled={r === 0} aria-label="Move row up">↑</button>
                  <button type="button" className="px-1 text-slate-500 disabled:opacity-30" onClick={() => moveRow(r, 1)} disabled={r === t.rows.length - 1} aria-label="Move row down">↓</button>
                  <button type="button" className="px-1 text-red-600" onClick={() => delRow(r)} aria-label={`Remove row ${r + 1}`}>✕</button>
                </td>
                {row.map((cell, c) => (
                  <td key={c} className="border-b border-l border-slate-100 p-1">
                    <div className="flex items-center gap-1">
                      <input className="input !py-1 text-xs" value={cellText(cell)} maxLength={200} onChange={(e) => setCell(r, c, e.target.value)} onPaste={(e) => paste(e, r, c)} aria-label={`Row ${r + 1}, column ${c + 1}`} />
                      <button type="button" onClick={() => setLinkAt(linkAt && linkAt.r === r && linkAt.c === c ? null : { r, c })} title={cellLink(cell) ? `Linked to ${cellLink(cell).u}` : 'Add a hyperlink'} aria-label={`Hyperlink for row ${r + 1}, column ${c + 1}`}
                        className={cn('shrink-0 rounded px-1 text-sm', cellLink(cell) ? 'bg-navy-100 text-navy-700' : 'text-slate-400 hover:text-navy-700')}>🔗</button>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {linkAt && t.rows[linkAt.r]?.[linkAt.c] !== undefined && (
        <CellLinkPanel key={`${linkAt.r}-${linkAt.c}`} cell={t.rows[linkAt.r][linkAt.c]} label={`row ${linkAt.r + 1}, column ${linkAt.c + 1}`} onClose={() => setLinkAt(null)} onApply={(v) => { setCellRaw(linkAt.r, linkAt.c, v); setLinkAt(null); }} />
      )}
      <div className="flex gap-2">
        <button type="button" className="btn btn-outline btn-sm" onClick={addRow} disabled={t.rows.length >= 300}>+ Add row</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={addCol} disabled={cols >= 12}>+ Add column</button>
      </div>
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
        const title = (typeof f.itemLabel === 'function' ? f.itemLabel(item) : f.itemLabel && item?.[f.itemLabel]) || `${(f.itemNoun || 'Item').replace(/^./, (c) => c.toUpperCase())} ${i + 1}`;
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
