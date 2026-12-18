'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export function CookieNotice({ text }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem('cookie-ok')) setShow(true); } catch { setShow(true); }
  }, []);
  if (!show) return null;
  const accept = () => { try { localStorage.setItem('cookie-ok', '1'); } catch { /* private mode */ } setShow(false); };
  return (
    <div role="dialog" aria-label="Cookie notice" className="fixed inset-x-3 bottom-3 z-[80] mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-lift sm:flex sm:items-center sm:gap-4">
      <p className="text-sm text-slate-700">{text} <Link href="/privacy-policy" className="link">Privacy Policy</Link></p>
      <button className="btn btn-primary btn-sm mt-3 shrink-0 sm:mt-0" onClick={accept}>Got it</button>
    </div>
  );
}

export function WhatsAppButton({ number, school }) {
  const n = String(number || '').replace(/\D/g, '');
  if (!n) return null;
  return (
    <a href={`https://wa.me/${n}?text=${encodeURIComponent(`Hello ${school}, I would like to know more.`)}`} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
      className="fixed bottom-4 left-4 z-[70] flex h-13 items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-bold text-white shadow-lift transition hover:scale-105">
      <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden><path d="M20.5 3.5A11.4 11.4 0 0 0 1.9 17.3L.5 23.5l6.3-1.6A11.4 11.4 0 0 0 12 23.5 11.5 11.5 0 0 0 20.5 3.5ZM12 21.6a9.5 9.5 0 0 1-4.8-1.3l-.4-.2-3.7 1 1-3.6-.2-.4a9.5 9.5 0 1 1 8.1 4.5Zm5.2-7.1c-.3-.1-1.7-.8-1.9-.9s-.5-.1-.7.1-.8.9-.9 1.1-.3.2-.6.1a7.8 7.8 0 0 1-3.9-3.4c-.3-.5.3-.5.8-1.5a.6.6 0 0 0 0-.5c-.1-.1-.7-1.6-.9-2.2s-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.3 3.3 0 0 0-1 2.4 5.7 5.7 0 0 0 1.2 3 13 13 0 0 0 5 4.4c1.8.7 2.5.8 3.4.7a2.9 2.9 0 0 0 1.9-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3Z" /></svg>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
