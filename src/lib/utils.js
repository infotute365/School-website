export function cn(...a) {
  return a.flat().filter(Boolean).join(' ');
}

import { splitFocus, withFocus } from './imageFocus.js';
export function slugify(s = '') {
  return String(s)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function stripHtml(html = '') {
  return String(html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

export function excerpt(text = '', n = 140) {
  const t = stripHtml(text);
  return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t;
}

// Dates entered in the admin are date-only values stored as UTC midnight, so they are displayed in UTC
// (this keeps "15 Dec" as 15 Dec for every visitor, whatever their time zone).
const DATE_OPTS = { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' };
export function fmtDate(d, opts = DATE_OPTS) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt)) return '';
  return dt.toLocaleDateString('en-IN', opts);
}
// Real timestamps (createdAt etc.) are shown in the school's time zone.
export function fmtDateTime(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt)) return '';
  return dt.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
}

// Date + time pickers work in the school's time zone (India, fixed UTC+05:30, no daylight saving).
const IST_MS = 5.5 * 3600 * 1000;
/** Stored date -> "2026-12-28T15:00" for <input type=datetime-local>, in school time. */
export function toInputDateTime(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt)) return '';
  return new Date(dt.getTime() + IST_MS).toISOString().slice(0, 16);
}
/** "2026-12-28T15:00" (school time) -> Date. Full ISO strings (with Z / offset) are taken as they are. */
export function parseSchoolDateTime(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/.exec(String(s).trim());
  if (!m) return new Date(s);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - IST_MS);
}

// "2026-12-15" for <input type=date>
export function toInputDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt)) return '';
  return dt.toISOString().slice(0, 10);
}

export function uid(prefix = 's') {
  return prefix + '_' + Math.random().toString(36).slice(2, 10);
}

// Uploaded images get a "-t.webp" thumbnail next to the original.
export function thumbOf(url) {
  if (typeof url !== 'string') return url;
  const { src, focus } = splitFocus(url);
  if (focus) return withFocus(thumbOf(src), focus); // keep the focus on the thumbnail
  if (url.startsWith('/api/files/') && url.endsWith('.webp') && !url.endsWith('-t.webp')) {
    return url.replace(/\.webp$/, '-t.webp');
  }
  if (url.includes('res.cloudinary.com') && url.includes('/image/upload/') && !url.includes('/w_480')) {
    return url.replace('/image/upload/', '/image/upload/w_480,c_limit,q_auto,f_auto/');
  }
  return url;
}

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

export function isSafeUrl(u = '') {
  return /^(https?:\/\/|\/|mailto:|tel:|#)/i.test(u.trim());
}

export function safeUrl(u = '') {
  return isSafeUrl(u) ? u : '#';
}

// YouTube / Vimeo link → embeddable URL (null if not a supported video link)
export function videoEmbed(u = '') {
  const s = String(u).trim();
  let m = s.match(/^https?:\/\/(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{11})/i)
    || s.match(/^https?:\/\/youtu\.be\/([\w-]{11})/i)
    || s.match(/^https?:\/\/(?:www\.)?youtube\.com\/(?:embed|shorts)\/([\w-]{11})/i);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  m = s.match(/^https?:\/\/(?:www\.)?vimeo\.com\/(?:video\/)?(\d+)/i);
  if (m) return `https://player.vimeo.com/video/${m[1]}`;
  return null;
}

export function youtubeThumb(u = '') {
  const m = String(u).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : '';
}
