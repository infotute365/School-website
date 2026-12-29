'use client';
// Renders a builder page. For visitors it is just the sections; for signed-in editors in Editing Mode it becomes the
// page builder: select / edit / reorder (drag & drop) / duplicate / hide / delete / add sections, preview on
// desktop-tablet-mobile, save a draft, then publish (administrators) or submit for approval (content editors).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RenderSection } from '@/components/sections/Sections.jsx';
import { SECTION_TYPES, SECTION_GROUPS, STYLE_FIELDS, newSection, dynamicNeeds, DEFAULT_STYLE } from '@/lib/sections.js';
import { api, errorMap, defaultsFor } from '@/lib/client.js';
import { can } from '@/lib/permissions.js';
import { uid, cn } from '@/lib/utils.js';
import { useToast } from '@/components/Toast.jsx';
import { useEditor, Drawer, Modal } from './EditorProvider.jsx';
import { FieldsForm } from './fields.jsx';

const ICON = {
  hero: '🖼️', welcome: '👋', messages: '💬', stats: '📊', notices: '📌', events: '🗓️', news: '📰', galleryFeatured: '📸', toppers: '🏆', teachers: '👩‍🏫',
  calendar: '📅', facebook: '👍', admissionCta: '🎓', contactMap: '📍', heading: 'H', richText: '¶', imageText: '◧', cards: '▦', banner: '🌄',
  imageGallery: '🖼', buttons: '⏺', video: '▶️', spacer: '↕',
};

export default function PageCanvas({ slug, path, liveSections, data: initialData, settings }) {
  const ed = useEditor();
  const me = ed.me;
  const toast = useToast();
  const router = useRouter();
  const editing = ed.editMode && can(me, 'pages');

  const [working, setWorking] = useState(null); // { sections, title, seo }
  const [server, setServer] = useState(null); // { hasDraft, pending, rejection }
  const [data, setData] = useState(initialData || {});
  const [activeId, setActiveId] = useState(null);
  const [tab, setTab] = useState('content');
  const [adding, setAdding] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(false);
  const [metaOpen, setMetaOpen] = useState(false);
  const [overIdx, setOverIdx] = useState(null);
  const dragId = useRef(null);
  const canPublish = can(me, 'publish');

  // ---- load the working copy (draft if there is one, otherwise live) when Editing Mode starts
  const loadWorking = useCallback(async () => {
    try {
      const { page } = await api(`/api/admin/pages/${slug}`);
      const d = page.draft?.exists;
      setWorking({ sections: (d ? page.draft.sections : page.sections) || [], title: (d ? page.draft.title : page.title) || page.title, seo: (d ? page.draft.seo : page.seo) || {} });
      setServer({ hasDraft: !!d, pending: page.draft?.pendingRequest || null, rejection: page.draft?.lastRejection || '' });
      setDirty(false);
    } catch (e) { toast(e.message, 'error'); }
  }, [slug, toast]);

  useEffect(() => { if (editing && !working) loadWorking(); }, [editing, working, loadWorking]);
  useEffect(() => { if (ed.panel && ed.panel.kind !== 'manage') setActiveId(null); }, [ed.panel]);
  useEffect(() => { if (!editing) { setActiveId(null); setAdding(null); } }, [editing]);

  // ---- make sure data for newly added data-driven sections is available
  const sections = editing && working ? working.sections : liveSections;
  const needs = useMemo(() => dynamicNeeds(sections), [sections]);
  useEffect(() => {
    const missing = needs.filter((k) => !(k in data));
    if (!missing.length) return;
    api(`/api/public/data?types=${missing.join(',')}`).then((r) => setData((d) => ({ ...d, ...r.data }))).catch(() => {});
  }, [needs, data]);
  const refetch = useCallback((keys) => api(`/api/public/data?types=${keys.join(',')}`).then((r) => setData((d) => ({ ...d, ...r.data }))).catch(() => {}), []);

  // ---- section operations
  const mutate = (fn) => { setWorking((w) => ({ ...w, sections: fn(w.sections) })); setDirty(true); };
  const update = (id, patch) => mutate((a) => a.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const setContent = (id, k, v) => mutate((a) => a.map((s) => (s.id === id ? { ...s, content: { ...s.content, [k]: v } } : s)));
  const setStyle = (id, k, v) => mutate((a) => a.map((s) => (s.id === id ? { ...s, style: { ...s.style, [k]: v } } : s)));
  const move = (i, d) => mutate((a) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j], b[i]]; return b; });
  const remove = (id) => { if (!window.confirm('Delete this section from the page?')) return; mutate((a) => a.filter((s) => s.id !== id)); if (activeId === id) setActiveId(null); };
  const duplicate = (id) => mutate((a) => { const i = a.findIndex((s) => s.id === id); const c = JSON.parse(JSON.stringify(a[i])); c.id = uid('sec'); const b = [...a]; b.splice(i + 1, 0, c); return b; });
  const insert = (type, index) => {
    const s = newSection(type);
    mutate((a) => { const b = [...a]; b.splice(index, 0, s); return b; });
    setAdding(null); ed.closePanel(); setActiveId(s.id); setTab('content');
    setTimeout(() => document.getElementById(`shell-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };
  const dropAt = (to) => {
    const id = dragId.current; dragId.current = null; setOverIdx(null);
    if (!id) return;
    mutate((a) => { const from = a.findIndex((s) => s.id === id); if (from < 0) return a; const b = [...a]; const [m] = b.splice(from, 1); b.splice(from < to ? to - 1 : to, 0, m); return b; });
  };

  // ---- draft / publish / approval
  const body = () => ({ sections: working.sections, title: working.title, seo: working.seo });
  const saveDraft = async (quiet) => {
    setBusy('save'); setErrors({});
    try {
      await api(`/api/admin/pages/${slug}`, { method: 'PUT', body: body() });
      setDirty(false); setServer((s) => ({ ...s, hasDraft: true }));
      if (!quiet) toast('Draft saved. Visitors still see the published version.', 'info');
      return true;
    } catch (e) { setErrors(errorMap(e)); toast(e.message, 'error'); return false; } finally { setBusy(''); }
  };
  const publish = async () => {
    if (dirty && !(await saveDraft(true))) return;
    if (!window.confirm('Publish these changes to the live website?')) return;
    setBusy('publish');
    try {
      await api(`/api/admin/pages/${slug}/publish`, { method: 'POST' });
      toast('Published! The changes are now live.');
      setServer({ hasDraft: false, pending: null, rejection: '' }); setDirty(false);
      router.refresh();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const submit = async () => {
    if (dirty && !(await saveDraft(true))) return;
    setBusy('submit');
    try {
      const r = await api(`/api/admin/pages/${slug}/submit`, { method: 'POST' });
      toast('Submitted for approval. An administrator will review it.', 'info');
      setServer((s) => ({ ...s, pending: r.requestId, rejection: '' }));
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const discard = async () => {
    if (!window.confirm('Discard all unpublished changes to this page? This cannot be undone.')) return;
    setBusy('discard');
    try {
      if (server?.hasDraft) await api(`/api/admin/pages/${slug}/discard`, { method: 'POST' });
      await loadWorking(); toast('Draft discarded.', 'info');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const openPreview = async (dev) => { if (dirty && !(await saveDraft(true))) return; setPreview(typeof dev === 'string' ? dev : true); };

  // handlers live in a ref (stable identity); only display state goes through React state
  ed.pageApiRef.current = editing ? { save: () => saveDraft(false), publish, submit, discard, preview: openPreview, settings: () => setMetaOpen(true), reset: () => { setWorking(null); setServer(null); setDirty(false); } } : null;
  const { setPageStatus } = ed;
  useEffect(() => {
    if (!editing || !working) { setPageStatus(null); return undefined; }
    setPageStatus({ dirty, busy, hasDraft: !!server?.hasDraft, pending: !!server?.pending, rejection: server?.rejection, canPublish });
    return () => setPageStatus(null);
  }, [editing, working, dirty, busy, server, canPublish, setPageStatus]);

  const activeIdx = working ? working.sections.findIndex((s) => s.id === activeId) : -1;
  const active = activeIdx >= 0 ? working.sections[activeIdx] : null;
  const def = active ? SECTION_TYPES[active.type] : null;

  // ---------------------------------------------------------------- visitor view
  if (!editing || !working) {
    return <>{liveSections.filter((s) => s.visible !== false).map((s) => <RenderSection key={s.id} section={s} data={data} settings={settings} />)}</>;
  }

  // ---------------------------------------------------------------- editor view
  const list = working.sections;
  return (
    <div>
      <AddBar onClick={() => setAdding(0)} active={overIdx === 0} onDragOver={(e) => { e.preventDefault(); setOverIdx(0); }} onDrop={() => dropAt(0)} />
      {list.length === 0 && (
        <div className="container-x py-24 text-center">
          <p className="font-display text-2xl font-bold text-navy-900">This page is empty</p>
          <p className="mt-2 text-slate-500">Add your first section to start building.</p>
          <button className="btn btn-gold mt-5" onClick={() => setAdding(0)}>＋ Add section</button>
        </div>
      )}
      {list.map((s, i) => (
        <div key={s.id}>
          <div
            id={`shell-${s.id}`}
            className={cn('edit-outline group/shell relative', activeId === s.id && 'is-active', s.visible === false && 'opacity-45')}
            onClickCapture={(e) => { if (e.target.closest('[data-edit-ui]')) return; e.preventDefault(); e.stopPropagation(); ed.closePanel(); setActiveId(s.id); setTab('content'); }}
            onDragOver={(e) => { if (!dragId.current) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); setOverIdx(e.clientY < r.top + r.height / 2 ? i : i + 1); }}
            onDrop={(e) => { e.preventDefault(); dropAt(overIdx ?? i); }}
          >
            <span data-edit-ui className="pointer-events-none absolute left-2 top-2 z-30 rounded-md bg-navy-900/90 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-gold-300 opacity-0 shadow transition group-hover/shell:opacity-100">
              {ICON[s.type]} {SECTION_TYPES[s.type]?.label}{s.visible === false ? ' · hidden' : ''}
            </span>
            <div data-edit-ui className={cn('absolute right-2 top-2 z-30 flex items-center gap-0.5 rounded-lg bg-navy-900 p-1 text-white shadow-lg ring-1 ring-gold-400/60 transition', activeId === s.id ? 'opacity-100' : 'opacity-0 group-hover/shell:opacity-100 focus-within:opacity-100')}>
              <span draggable onDragStart={(e) => { dragId.current = s.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); }} onDragEnd={() => { dragId.current = null; setOverIdx(null); }} className="cursor-grab select-none rounded px-2 py-1 text-sm hover:bg-white/15" title="Drag to reorder" aria-label="Drag to reorder">⋮⋮</span>
              <TB label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</TB>
              <TB label="Move down" onClick={() => move(i, 1)} disabled={i === list.length - 1}>↓</TB>
              <TB label="Edit section" onClick={() => { ed.closePanel(); setActiveId(s.id); setTab('content'); }}>✎</TB>
              <TB label="Duplicate" onClick={() => duplicate(s.id)}>⧉</TB>
              <TB label={s.visible === false ? 'Show section' : 'Hide section'} onClick={() => update(s.id, { visible: s.visible === false })}>{s.visible === false ? '🙈' : '👁'}</TB>
              <TB label="Delete" onClick={() => remove(s.id)}>🗑</TB>
            </div>
            <RenderSection section={s} data={data} settings={settings} editing />
          </div>
          <AddBar onClick={() => setAdding(i + 1)} active={overIdx === i + 1} onDragOver={(e) => { e.preventDefault(); setOverIdx(i + 1); }} onDrop={() => dropAt(i + 1)} />
        </div>
      ))}

      {adding !== null && <AddSectionModal onClose={() => setAdding(null)} onPick={(t) => insert(t, adding)} />}

      {active && def && (
        <Drawer title={`${ICON[active.type] || ''} ${def.label}`} onClose={() => setActiveId(null)} wide>
          <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm font-semibold" role="tablist">
            {[['content', 'Content'], ['style', 'Layout & style']].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn('flex-1 rounded-md px-3 py-1.5', tab === k ? 'bg-white text-navy-900 shadow' : 'text-slate-600')}>{l}</button>
            ))}
          </div>
          {def.help && tab === 'content' && <p className="mb-4 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900">{def.help}</p>}
          {tab === 'content'
            ? <FieldsForm fields={def.fields} values={defaultsFor(def.fields, active.content)} onChange={(k, v) => setContent(active.id, k, v)} errors={errors} path={`sections[${activeIdx}].content`} onManage={(f) => ed.openPanel({ kind: 'manage', resource: f.resource, onChange: () => refetch(def.dynamic?.length ? def.dynamic : ['banners']) })} />
            : (
              <>
                <FieldsForm fields={STYLE_FIELDS} values={{ ...DEFAULT_STYLE, ...active.style }} onChange={(k, v) => setStyle(active.id, k, v)} errors={errors} path={`sections[${activeIdx}].style`} />
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold text-slate-600">See how the page looks on a device (saves your draft first)</p>
                  <div className="flex gap-2">{DEVICES.map(([k, l]) => <button key={k} type="button" className="btn btn-outline btn-sm" onClick={() => openPreview(k)}>{l === 'Desktop' ? '🖥' : l === 'Tablet' ? '💻' : '📱'} {l}</button>)}</div>
                </div>
              </>
            )}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            <button className="btn btn-primary btn-sm" onClick={() => setActiveId(null)}>Done</button>
            <button className="btn btn-outline btn-sm" onClick={() => duplicate(active.id)}>Duplicate</button>
            <button className="btn btn-outline btn-sm" onClick={() => update(active.id, { visible: active.visible === false })}>{active.visible === false ? 'Show' : 'Hide'}</button>
            <button className="btn btn-ghost btn-sm ml-auto text-red-600" onClick={() => remove(active.id)}>Delete</button>
          </div>
          <p className="mt-3 text-xs text-slate-500">Changes appear on the page immediately. Use <b>Save draft</b> then <b>{canPublish ? 'Publish' : 'Submit for approval'}</b> in the bar below.</p>
        </Drawer>
      )}

      {metaOpen && (
        <Drawer title="Page title & SEO" onClose={() => setMetaOpen(false)}>
          <FieldsForm
            fields={[{ name: 'title', label: 'Page title', type: 'text', required: true, max: 120 }, { name: 'seoTitle', label: 'SEO title (shown in Google)', type: 'text', max: 120 }, { name: 'seoDescription', label: 'SEO description (max 160 characters)', type: 'textarea', rows: 3, max: 200 }, { name: 'ogImage', label: 'Social-share image', type: 'image' }]}
            values={{ title: working.title, seoTitle: working.seo?.title || '', seoDescription: working.seo?.description || '', ogImage: working.seo?.ogImage || '' }}
            onChange={(k, v) => { setWorking((w) => ({ ...w, ...(k === 'title' ? { title: v } : { seo: { ...w.seo, [{ seoTitle: 'title', seoDescription: 'description', ogImage: 'ogImage' }[k]]: v } }) })); setDirty(true); }}
            errors={errors}
          />
          <p className="mt-4 text-xs text-slate-500">Page address: <code>{path}</code></p>
          <a className="link mt-2 inline-block text-sm" href={`/admin/versions?resource=pages&docId=${slug}`} target="_blank" rel="noopener noreferrer">Open version history ↗</a>
        </Drawer>
      )}

      {preview && <PreviewModal path={path} start={typeof preview === 'string' ? preview : 'desktop'} onClose={() => setPreview(false)} />}
    </div>
  );
}

function TB({ children, label, ...rest }) {
  return <button type="button" title={label} aria-label={label} className="h-8 min-w-8 rounded px-1.5 text-sm hover:bg-white/15 disabled:opacity-30" {...rest}>{children}</button>;
}

function AddBar({ onClick, active, ...drag }) {
  return (
    <div data-edit-ui className={cn('group/add relative z-20 flex h-6 items-center justify-center', active && 'bg-gold-200')} {...drag}>
      <div className={cn('absolute inset-x-0 top-1/2 border-t-2 border-dashed border-gold-400/0 transition group-hover/add:border-gold-400', active && 'border-gold-500')} />
      <button type="button" onClick={onClick} className="relative rounded-full bg-gold-400 px-3 py-0.5 text-xs font-bold text-navy-950 opacity-0 shadow transition focus:opacity-100 group-hover/add:opacity-100">＋ Add section</button>
    </div>
  );
}

function AddSectionModal({ onClose, onPick }) {
  return (
    <Modal title="Add a section" onClose={onClose} size="max-w-3xl">
      {SECTION_GROUPS.map((g) => (
        <div key={g} className="mb-6">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{g}</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(SECTION_TYPES).filter(([, d]) => d.group === g && !d.legacy).map(([type, d]) => (
              <button key={type} onClick={() => onPick(type)} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-gold-400 hover:bg-gold-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-lg" aria-hidden>{ICON[type]}</span>
                <span className="text-sm font-semibold text-navy-900">{d.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </Modal>
  );
}

const DEVICES = [['desktop', 'Desktop', '100%'], ['tablet', 'Tablet', '820px'], ['mobile', 'Mobile', '390px']];
function PreviewModal({ path, onClose, start = 'desktop' }) {
  const [dev, setDev] = useState(start);
  const w = DEVICES.find((d) => d[0] === dev)[2];
  const sep = path.includes('?') ? '&' : '?';
  return (
    <div data-edit-ui className="fixed inset-0 z-[120] flex flex-col bg-slate-900/95">
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-white">
        <p className="font-display text-lg font-bold">Preview <span className="text-sm font-normal text-white/60">— unpublished draft, only you can see this</span></p>
        <div className="flex items-center gap-1 rounded-lg bg-white/10 p-1">
          {DEVICES.map(([k, l]) => <button key={k} onClick={() => setDev(k)} className={cn('rounded-md px-3 py-1 text-sm font-semibold', dev === k ? 'bg-gold-400 text-navy-950' : 'text-white/80 hover:bg-white/10')}>{l}</button>)}
        </div>
        <button className="btn btn-outline-light btn-sm" onClick={onClose}>Close preview</button>
      </header>
      <div className="flex-1 overflow-auto px-2 pb-4">
        <iframe title="Draft preview" src={`${path}${sep}preview=draft`} className="mx-auto h-full min-h-[600px] rounded-lg bg-white shadow-2xl transition-all" style={{ width: w, maxWidth: '100%' }} />
      </div>
    </div>
  );
}
