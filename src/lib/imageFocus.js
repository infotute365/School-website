// Image focus, zoom and display frame travel inside the image URL as a fragment:
//   "/api/files/x.webp#f=30,35,135"               focus x%, y%, zoom%
//   "/api/files/x.webp#f=30,35,135,portrait"      + the frame the image is shown in
//   "/api/files/x.webp#f=30,35,135,portrait,all"  + force that frame everywhere the image appears
// Browsers ignore fragments when loading, so plain consumers keep working and no model or form needs an
// extra field. Anything that needs the real file path calls splitFocus().
export const FRAMES = {
  auto: { label: 'Auto (page decides)' },
  round: { label: 'Round', ratio: '1 / 1', round: true },
  square: { label: 'Square 1:1', ratio: '1 / 1' },
  portrait: { label: 'Portrait 3:4', ratio: '3 / 4' },
  card: { label: 'Card 3:2', ratio: '3 / 2' },
  wide: { label: 'Wide 16:9', ratio: '16 / 9' },
  banner: { label: 'Banner 21:9', ratio: '21 / 9' },
};
const NUM = '\\d{1,3}(?:\\.\\d+)?';
export const FOCUS_TAIL = `#f=${NUM},${NUM},${NUM}(?:,(?:[a-z]+|c\\d{1,2}x\\d{1,2})(?:,all)?)?`;
const FRAG = new RegExp(`#f=(${NUM}),(${NUM}),(${NUM})(?:,([a-z]+|c\\d{1,2}x\\d{1,2}))?(?:,(all))?$`);
const clamp = (n, lo, hi) => Math.round(Math.min(hi, Math.max(lo, n)));

/** Valid frame id or "" (auto): a known name, or a custom ratio "c<w>x<h>" with 1..20 each. */
export function cleanFrame(f) {
  if (!f || f === 'auto') return '';
  if (FRAMES[f]) return f;
  const m = /^c(\d{1,2})x(\d{1,2})$/.exec(f);
  return m && +m[1] >= 1 && +m[1] <= 20 && +m[2] >= 1 && +m[2] <= 20 ? `c${+m[1]}x${+m[2]}` : '';
}
/** { ratio: "3 / 4", round } for a frame id, or null for auto. */
export function frameInfo(f) {
  f = cleanFrame(f);
  if (!f) return null;
  if (FRAMES[f]) return { ratio: FRAMES[f].ratio, round: !!FRAMES[f].round };
  const m = /^c(\d+)x(\d+)$/.exec(f);
  return { ratio: `${m[1]} / ${m[2]}`, round: false };
}

/** "url#f=..." -> { src, focus: {x,y,zoom,frame,force} | null } */
export function splitFocus(url) {
  if (typeof url !== 'string') return { src: url, focus: null };
  const m = url.match(FRAG);
  if (!m) return { src: url, focus: null };
  return { src: url.slice(0, m.index), focus: { x: clamp(+m[1], 0, 100), y: clamp(+m[2], 0, 100), zoom: clamp(+m[3], 100, 200), frame: cleanFrame(m[4]), force: !!m[5] && !!cleanFrame(m[4]) } };
}
/** Attach (or replace) a focus on a URL. Centred, un-zoomed, frame-less focus removes the fragment. */
export function withFocus(url, focus) {
  const { src } = splitFocus(url);
  if (!src) return '';
  if (!focus) return src;
  const x = clamp(focus.x ?? 50, 0, 100), y = clamp(focus.y ?? 50, 0, 100), zoom = clamp(focus.zoom ?? 100, 100, 200);
  const frame = cleanFrame(focus.frame);
  if (x === 50 && y === 50 && zoom === 100 && !frame) return src;
  return `${src}#f=${x},${y},${zoom}${frame ? `,${frame}${focus.force ? ',all' : ''}` : ''}`;
}
/** Canonical form of a stored URL's fragment (clamped); the URL itself is untouched. */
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
