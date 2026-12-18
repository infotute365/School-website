'use client';
// Front-end editing shell: detects a signed-in admin, toggles Editing Mode, hosts the side panels and the edit bar.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client.js';
import { can, canAny } from '@/lib/permissions.js';
import { RESOURCES } from '@/lib/resources.js';
import { SETTINGS_GROUPS } from '@/lib/settingsForms.js';
import { ToastProvider, MeContext, useToast } from '@/components/Toast.jsx';
import { RecordForm, SettingsForm } from './RecordForm.jsx';
import { ResourceManager } from './ResourceManager.jsx';
import { cn } from '@/lib/utils.js';

const EditorCtx = createContext(null);
const NOOP = {
  me: null, canEdit: false, editMode: false, panel: null, openPanel() {}, closePanel() {}, pageApiRef: { current: null }, setPageStatus() {}, refresh() {},
};
export const useEditor = () => useContext(EditorCtx) || NOOP;

const EDIT_PERMS = ['pages', 'banners', 'messages', 'notices', 'gallery', 'events', 'calendar', 'news', 'toppers', 'teachers', 'staff', 'documents', 'settings'];

export function Drawer({ title, onClose, children, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <aside data-edit-ui className={cn('fixed right-0 top-0 z-[90] flex h-full w-full animate-slideIn flex-col bg-white shadow-2xl', wide ? 'sm:w-[560px]' : 'sm:w-[440px]')} role="dialog" aria-label={title}>
      <header className="flex items-center justify-between border-b border-slate-200 bg-navy-900 px-4 py-3 text-white">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <button className="rounded px-2 text-2xl leading-none hover:bg-white/10" onClick={onClose} aria-label="Close panel">×</button>
      </header>
      <div className="flex-1 overflow-y-auto p-4">{children}</div>
    </aside>
  );
}

export function Modal({ title, onClose, children, size = 'max-w-4xl' }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div data-edit-ui className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={cn('flex max-h-full w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl', size)} role="dialog" aria-modal="true" aria-label={title}>
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="font-display text-xl font-bold text-navy-900">{title}</h2>
          <button className="rounded px-2 text-2xl leading-none text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function PanelHost({ panel, close, refresh }) {
  if (!panel) return null;
  if (panel.kind === 'record') {
    const cfg = RESOURCES[panel.resource];
    return (
      <Drawer title={`${panel.id ? 'Edit' : 'Add'} ${cfg.label.toLowerCase()}`} onClose={close} wide>
        <RecordForm resource={panel.resource} id={panel.id} onCancel={close} onDone={(r) => { close(); panel.onDone?.(r); refresh(); }} />
      </Drawer>
    );
  }
  if (panel.kind === 'settings') {
    return (
      <Drawer title={SETTINGS_GROUPS[panel.group].label} onClose={close} wide>
        <SettingsForm group={panel.group} onDone={() => refresh()} />
      </Drawer>
    );
  }
  if (panel.kind === 'manage') {
    const cfg = RESOURCES[panel.resource];
    return (
      <Modal title={`Manage ${cfg.plural.toLowerCase()}`} onClose={() => { close(); panel.onChange?.(); }}>
        <ResourceManager resource={panel.resource} onChange={() => { panel.onChange?.(); }} />
      </Modal>
    );
  }
  return null;
}

function EditBar({ me, editMode, setEditMode, pageStatus, pageApiRef }) {
  const toast = useToast();
  const api_ = () => pageApiRef.current || {};
  const exit = () => {
    if (pageStatus?.dirty && !window.confirm('You have unsaved changes. Leave editing mode and lose them?')) return;
    pageApiRef.current?.reset?.();
    setEditMode(false);
  };
  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.reload(); };
  const s = pageStatus;
  const btn = 'btn btn-sm';
  return (
    <div data-edit-ui className="fixed inset-x-0 bottom-0 z-[95] flex justify-center px-3 pb-3">
      <div className="flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-gold-400/50 bg-navy-950/95 px-3 py-2 text-white shadow-2xl backdrop-blur">
        {!editMode ? (
          <>
            <button className={cn(btn, 'btn-gold')} onClick={() => setEditMode(true)}>✎ Edit Website</button>
            <a className={cn(btn, 'btn-ghost text-white/80 hover:bg-white/10')} href="/admin">Admin panel</a>
          </>
        ) : (
          <>
            <span className="px-1 text-xs font-bold uppercase tracking-wider text-gold-300">Editing</span>
            {s ? (
              <>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', s.dirty ? 'bg-red-500/90' : s.pending ? 'bg-sky-500/90' : s.hasDraft ? 'bg-gold-400 text-navy-950' : 'bg-emerald-500/90')}>
                  {s.busy ? 'Working…' : s.dirty ? 'Unsaved changes' : s.pending ? 'Waiting for approval' : s.hasDraft ? 'Draft saved (not live)' : 'Live – no changes'}
                </span>
                <button className={cn(btn, 'btn-outline-light')} onClick={() => api_().settings?.()}>Page &amp; SEO</button>
                <button className={cn(btn, 'btn-outline-light')} onClick={() => api_().preview?.()} disabled={!!s.busy}>Preview</button>
                <button className={cn(btn, 'btn-outline-light')} onClick={() => api_().save?.()} disabled={!!s.busy || !s.dirty}>Save draft</button>
                {s.canPublish
                  ? <button className={cn(btn, 'btn-gold')} onClick={() => api_().publish?.()} disabled={!!s.busy || (!s.dirty && !s.hasDraft)}>Publish</button>
                  : <button className={cn(btn, 'btn-gold')} onClick={() => api_().submit?.()} disabled={!!s.busy || (!s.dirty && !s.hasDraft)}>Submit for approval</button>}
                {(s.hasDraft || s.dirty) && <button className={cn(btn, 'btn-ghost text-white/80 hover:bg-white/10')} onClick={() => api_().discard?.()} disabled={!!s.busy}>Discard</button>}
              </>
            ) : (
              <span className="text-xs text-white/75">Click the <b className="text-gold-300">✎</b> buttons to edit items on this page.</span>
            )}
            <button className={cn(btn, 'btn-ghost text-white hover:bg-white/10')} onClick={exit}>Exit</button>
          </>
        )}
        <button className={cn(btn, 'btn-ghost text-white/60 hover:bg-white/10')} onClick={logout} title={`Signed in as ${me.name}`}>Sign out</button>
      </div>
      {editMode && s?.rejection && (
        <div className="absolute bottom-16 max-w-md rounded-lg bg-red-600 px-3 py-2 text-xs text-white shadow-lg" role="alert">Last submission was not approved: {s.rejection}</div>
      )}
    </div>
  );
}

function Inner({ children }) {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [editMode, setEditModeState] = useState(false);
  const [panel, setPanel] = useState(null);
  const [pageStatus, setPageStatus] = useState(null);
  const pageApiRef = useRef(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (window.self !== window.top || q.has('preview')) return; // inside the preview frame: no editing chrome
    if (!document.cookie.split('; ').includes('cms_admin=1')) return;
    api('/api/auth/me').then((r) => {
      if (r.user && !r.user.mustChangePassword && canAny(r.user, EDIT_PERMS)) {
        setMe(r.user);
        if (q.get('edit') === '1') setEditModeState(true);
      }
    }).catch(() => {});
  }, []);

  const setEditMode = useCallback((v) => { setEditModeState(v); if (!v) setPanel(null); }, []);
  useEffect(() => { document.documentElement.toggleAttribute('data-edit-mode', editMode); }, [editMode]);
  useEffect(() => {
    if (!pageStatus?.dirty) return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [pageStatus?.dirty]);

  const closePanel = useCallback(() => setPanel(null), []);
  const openPanel = useCallback((p) => setPanel(p), []);
  const refresh = useCallback(() => router.refresh(), [router]);

  const value = useMemo(() => ({
    me, canEdit: !!me, editMode: !!me && editMode, setEditMode, panel, openPanel, closePanel, pageApiRef, setPageStatus, refresh,
  }), [me, editMode, setEditMode, panel, openPanel, closePanel, refresh]);

  return (
    <MeContext.Provider value={me}>
      <EditorCtx.Provider value={value}>
        {children}
        {me && <EditBar me={me} editMode={editMode} setEditMode={setEditMode} pageStatus={pageStatus} pageApiRef={pageApiRef} />}
        {me && editMode && <PanelHost panel={panel} close={closePanel} refresh={refresh} />}
      </EditorCtx.Provider>
    </MeContext.Provider>
  );
}

export function EditorProvider({ children }) {
  return <ToastProvider><Inner>{children}</Inner></ToastProvider>;
}

export { can };
