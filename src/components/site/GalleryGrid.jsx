'use client';
import { useCallback, useEffect, useState } from 'react';
import { Img } from '@/components/ui.jsx';
import { cn, thumbOf, videoEmbed, youtubeThumb } from '@/lib/utils.js';

// items: [{ url, thumb?, caption?, description?, type?: 'image'|'video' }]
export function GalleryGrid({ items = [], columns = 3, className }) {
  const [open, setOpen] = useState(-1);
  const cols = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'grid-cols-2 lg:grid-cols-4' }[columns] || 'sm:grid-cols-2 lg:grid-cols-3';
  return (
    <>
      <ul className={cn('grid grid-cols-1 gap-3 sm:gap-4', cols, className)}>
        {items.map((it, i) => {
          const isVideo = it.type === 'video';
          const preview = isVideo ? (it.thumb || youtubeThumb(it.url)) : (it.thumb || thumbOf(it.url));
          return (
            <li key={it.id || it.url + i}>
              <button type="button" onClick={() => setOpen(i)} className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-200 shadow-card focus-visible:outline-gold-500" aria-label={`Open ${it.caption || (isVideo ? 'video' : 'photo')} ${i + 1}`}>
                {preview ? <Img src={preview} alt={it.caption || ''} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <span className="flex h-full items-center justify-center text-4xl text-slate-400">▶</span>}
                {isVideo && <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-5xl text-white" aria-hidden>▶</span>}
                {it.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8 text-left text-sm font-medium text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">{it.caption}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {open >= 0 && <Lightbox items={items} index={open} setIndex={setOpen} />}
    </>
  );
}

function Lightbox({ items, index, setIndex }) {
  const close = useCallback(() => setIndex(-1), [setIndex]);
  const go = useCallback((d) => setIndex((i) => (i + d + items.length) % items.length), [items.length, setIndex]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [close, go]);
  const it = items[index];
  if (!it) return null;
  const embed = it.type === 'video' ? videoEmbed(it.url) : null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={close}>
      <button className="absolute right-4 top-4 rounded-full bg-white/10 px-3 py-1 text-2xl text-white hover:bg-white/20" onClick={close} aria-label="Close">×</button>
      {items.length > 1 && <>
        <button className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-4 py-2 text-3xl text-white hover:bg-white/20" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous">‹</button>
        <button className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-4 py-2 text-3xl text-white hover:bg-white/20" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next">›</button>
      </>}
      <figure className="flex max-h-full max-w-5xl flex-col items-center" onClick={(e) => e.stopPropagation()}>
        {it.type === 'video'
          ? embed
            ? <iframe src={embed} title={it.caption || 'Video'} className="aspect-video w-[90vw] max-w-4xl rounded-lg" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            : <video src={it.url} controls className="max-h-[80vh] rounded-lg" />
          : <img src={it.url} alt={it.caption || ''} className="max-h-[80vh] w-auto rounded-lg object-contain" />}
        {(it.caption || it.description) && (
          <figcaption className="mt-3 max-w-2xl text-center text-white">
            {it.caption && <p className="font-semibold">{it.caption}</p>}
            {it.description && <p className="mt-1 text-sm text-white/70">{it.description}</p>}
            <p className="mt-1 text-xs text-white/50">{index + 1} / {items.length}</p>
          </figcaption>
        )}
      </figure>
    </div>
  );
}
