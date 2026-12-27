'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client.js';
import { thumbOf, youtubeThumb, videoEmbed, cn } from '@/lib/utils.js';
import { Badge, Img } from '@/components/ui.jsx';
import { AdjustPanel } from '@/components/editor/fields.jsx';
import { splitFocus } from '@/lib/imageFocus.js';
import { useToast, useMe } from '@/components/Toast.jsx';
import { can } from '@/lib/permissions.js';
import { useFetch, PageTitle, Card, ErrorBox, Guard } from './bits.jsx';

function Tile({ img, canEdit, isCover, onChange, dragProps }) {
  const toast = useToast();
  const [cap, setCap] = useState(img.caption || '');
  const [adj, setAdj] = useState(false);
  const [draft, setDraft] = useState(img.url);
  const thumb = img.type === 'video' ? (img.thumb || youtubeThumb(img.url)) : thumbOf(img.thumb || img.url);
  const run = async (fn, ok) => { try { await fn(); if (ok) toast(ok, 'success'); onChange(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <li className={cn('overflow-hidden rounded-xl border bg-white', img.pending ? 'border-amber-300' : 'border-slate-200')} {...dragProps}>
      <div className="relative aspect-[4/3] bg-slate-100">
        {thumb ? <Img src={thumb} alt={img.caption || ''} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-3xl">🎬</div>}
        <div className="absolute left-2 top-2 flex gap-1">
          {img.type === 'video' && <Badge tone="blue">Video</Badge>}
          {img.pending && <Badge tone="amber">Awaiting approval</Badge>}
          {isCover && <Badge tone="green">Cover</Badge>}
        </div>
      </div>
      <div className="space-y-2 p-2">
        <input className="input !py-1 text-sm" value={cap} maxLength={200} placeholder="Caption" disabled={!canEdit} onChange={(e) => setCap(e.target.value)} onBlur={() => cap !== (img.caption || '') && run(() => api(`/api/admin/gallery/images/${img.id}`, { method: 'PATCH', body: { caption: cap } }), 'Caption saved.')} aria-label="Caption" />
        {canEdit && (
          <div className="flex justify-between text-xs">
            {img.type === 'image' ? <button className="text-navy-700 hover:underline" onClick={() => setAdj(!adj)}>Adjust{splitFocus(img.url).focus ? ' ✓' : ''}</button> : null}
            {img.type === 'image' && !isCover && !img.pending ? <button className="text-navy-700 hover:underline" onClick={() => run(() => api(`/api/admin/gallery/images/${img.id}`, { method: 'PATCH', body: { setCover: true } }), 'Cover updated.')}>Set as cover</button> : <span />}
            <button className="text-red-600 hover:underline" onClick={() => window.confirm('Delete this item?') && run(() => api(`/api/admin/gallery/images/${img.id}`, { method: 'DELETE' }), 'Deleted.')}>Delete</button>
          </div>
        )}
        {adj && canEdit && img.type === 'image' && (
          <AdjustPanel noFrame url={draft} onChange={setDraft} onClose={() => { setAdj(false); run(() => api(`/api/admin/gallery/images/${img.id}`, { method: 'PATCH', body: { focus: splitFocus(draft).focus } }), 'Photo position saved.'); }} />
        )}
      </div>
    </li>
  );
}

function Inner({ albumId }) {
  const me = useMe();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/api/admin/gallery/${albumId}/images`);
  const [busy, setBusy] = useState(false);
  const [video, setVideo] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef(null);
  const dragId = useRef(null);
  const admin = can(me, 'publish');
  const items = data?.items || [];

  const upload = async (files, extra = {}) => {
    const form = new FormData();
    for (const f of files) form.append('file', f);
    for (const [k, v] of Object.entries(extra)) form.append(k, v);
    setBusy(true);
    try {
      const r = await api(`/api/admin/gallery/${albumId}/images`, { method: 'POST', form });
      const bad = r.failures?.length ? ` ${r.failures.length} file(s) skipped: ${r.failures.map((x) => `${x.name} (${x.error})`).join('; ')}` : '';
      toast(r.pending ? `Submitted for approval.${bad}` : `Added ${r.items.length}.${bad}`, bad ? 'info' : r.pending ? 'info' : 'success');
      reload();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const drop = async (overId) => {
    const from = items.findIndex((i) => i.id === dragId.current);
    const to = items.findIndex((i) => i.id === overId);
    dragId.current = null;
    if (!admin || from < 0 || to < 0 || from === to) return;
    const a = [...items]; const [m] = a.splice(from, 1); a.splice(to, 0, m);
    try { await api(`/api/admin/gallery/${albumId}/images`, { method: 'PUT', body: { ids: a.map((x) => x.id) } }); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div>
      <Link href="/admin/r/albums" className="btn btn-ghost btn-sm mb-3">← Back to albums</Link>
      <PageTitle title={data?.album?.title || 'Album photos'} sub={admin ? 'Drag photos to reorder. Images are compressed automatically.' : 'Your uploads are sent to an administrator for approval before they appear on the website.'} />
      <ErrorBox>{error}</ErrorBox>
      <Card className="mb-5">
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) upload([...e.dataTransfer.files]); }}
          className={cn('flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center', over ? 'border-gold-500 bg-gold-50' : 'border-slate-300')}
        >
          <p className="font-semibold text-navy-900">Drop photos or videos here</p>
          <p className="text-sm text-slate-500">JPG, PNG, WebP or MP4 · up to 40 at once</p>
          <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" className="sr-only" id="pick" onChange={(e) => e.target.files.length && upload([...e.target.files])} />
          <label htmlFor="pick" className={cn('btn btn-primary cursor-pointer', busy && 'pointer-events-none opacity-60')}>{busy ? 'Uploading…' : 'Choose files'}</label>
        </div>
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (videoEmbed(video)) { upload([], { videoUrl: video }); setVideo(''); } else toast('Paste a YouTube or Vimeo link.', 'error'); }}>
          <input className="input min-w-0 flex-1" value={video} onChange={(e) => setVideo(e.target.value)} placeholder="Or paste a YouTube / Vimeo video link" aria-label="Video link" />
          <button className="btn btn-outline" disabled={busy || !video}>Add video</button>
        </form>
      </Card>
      {loading && !data && <p className="text-slate-500">Loading…</p>}
      {data && !items.length && <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">No photos yet.</p>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {items.map((img) => {
          const canEdit = admin || (img.pending && String(img.uploadedBy) === me.id);
          return <Tile key={img.id} img={img} canEdit={canEdit} isCover={data.album.cover && (data.album.cover === img.thumb || data.album.cover === img.url)} onChange={reload} dragProps={admin ? { draggable: true, onDragStart: () => { dragId.current = img.id; }, onDragOver: (e) => e.preventDefault(), onDrop: () => drop(img.id) } : {}} />;
        })}
      </ul>
    </div>
  );
}

export default function AlbumPhotos({ albumId }) {
  return <Guard perm="gallery"><Inner albumId={albumId} /></Guard>;
}
