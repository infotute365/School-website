'use client';
import { useState } from 'react';

// "View" (inline PDF preview) + "Download" buttons for an uploaded PDF
export function PdfActions({ url, title = 'document', size = 'sm' }) {
  const [open, setOpen] = useState(false);
  if (!url) return null;
  const local = url.startsWith('/api/files/');
  const dl = local ? `${url}?download=1&name=${encodeURIComponent(title)}` : url;
  const cls = size === 'sm' ? 'btn btn-sm' : 'btn';
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${cls} btn-outline`} onClick={() => setOpen(true)} aria-haspopup="dialog">👁 View</button>
        <a className={`${cls} btn-primary`} href={dl} {...(local ? {} : { target: '_blank', rel: 'noopener noreferrer' })} download={local ? undefined : undefined}>⬇ Download</a>
      </div>
      {open && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-black/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Preview of ${title}`} onClick={() => setOpen(false)}>
          <div className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2">
              <p className="truncate font-semibold text-navy-900">{title}</p>
              <div className="flex gap-2"><a className="btn btn-primary btn-sm" href={dl}>Download</a><button className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Close</button></div>
            </div>
            <iframe src={url} title={title} className="h-full w-full flex-1" />
          </div>
        </div>
      )}
    </>
  );
}
