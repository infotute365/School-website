// Image focus + zoom travels inside the image URL as a fragment: "/api/files/x.webp#f=30,35,135"
// (x%, y%, zoom%). Browsers ignore fragments when loading, so plain consumers keep working,
// and no model or form needs an extra field. Anything that needs the real file path calls splitFocus().
const FRAG = /#f=(\d{1,3}(?:\.\d+)?),(\d{1,3}(?:\.\d+)?),(\d{1,3}(?:\.\d+)?)$/;
const clamp = (n, lo, hi) => Math.round(Math.min(hi, Math.max(lo, n)));

/** "url#f=x,y,z" → { src: "url", focus: {x,y,zoom} | null } */
export function splitFocus(url) {
  if (typeof url !== 'string') return { src: url, focus: null };
  const m = url.match(FRAG);
  if (!m) return { src: url, focus: null };
  return { src: url.slice(0, m.index), focus: { x: clamp(+m[1], 0, 100), y: clamp(+m[2], 0, 100), zoom: clamp(+m[3], 100, 200) } };
}
/** Attach (or replace) a focus on a URL. A centred, un-zoomed focus removes the fragment. */
export function withFocus(url, focus) {
  const { src } = splitFocus(url);
  if (!src) return '';
  if (!focus) return src;
  const x = clamp(focus.x ?? 50, 0, 100), y = clamp(focus.y ?? 50, 0, 100), zoom = clamp(focus.zoom ?? 100, 100, 200);
  return x === 50 && y === 50 && zoom === 100 ? src : `${src}#f=${x},${y},${zoom}`;
}
/** Canonical form of a stored URL's focus fragment (clamped); the URL itself is untouched. */
export function normalizeFocus(url) {
  const { src, focus } = splitFocus(url);
  return focus ? withFocus(src, focus) : url;
}
/** Legacy "x,y,zoom" strings (older banner field). */
export function legacyFocus(v) {
  const [x, y, z] = String(v || '').split(',').map(Number);
  if (![x, y, z].every(Number.isFinite)) return null;
  return { x: clamp(x, 0, 100), y: clamp(y, 0, 100), zoom: clamp(z, 100, 200) };
}
