// Server-side validation + sanitising driven by the same field definitions the UI uses.
import { normalizeFocus, FOCUS_TAIL } from './imageFocus.js';
import sanitizeHtml from 'sanitize-html';
import { isSafeUrl, parseSchoolDateTime } from './utils.js';

export class ValidationError extends Error {
  constructor(errors) {
    super('Validation failed');
    this.errors = errors;
    this.status = 422;
  }
}

const RICH = {
  allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'a', 'img', 'hr',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span', 'div'],
  allowedAttributes: { a: ['href', 'target', 'rel', 'title'], img: ['src', 'alt', 'width', 'height'], '*': ['style'] },
  allowedStyles: { '*': { 'text-align': [/^(left|right|center|justify)$/] } },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
  transformTags: {
    a: (tag, attribs) => ({
      tagName: 'a',
      attribs: { ...attribs, ...(attribs.target === '_blank' ? { rel: 'noopener noreferrer' } : {}) },
    }),
  },
};

export function cleanRich(html) {
  return sanitizeHtml(String(html || '').slice(0, 200000), RICH);
}

const FILE_RE = new RegExp(String.raw`^(\/api\/files\/[A-Za-z0-9._\-/]+|\/demo\/[A-Za-z0-9._\-/]+|https?:\/\/[^\s"'<>]+?)(` + FOCUS_TAIL + String.raw`)?$`);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL_RE = /^[0-9+()\-\s]{6,20}$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const OID_RE = /^[a-f0-9]{24}$/i;

function optionValues(opts = []) {
  return opts.map((o) => (Array.isArray(o) ? o[0] : o));
}

function isEmpty(v) {
  return v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
}

const RAW = {
  allowedTags: [...RICH.allowedTags, 'h1', 'h5', 'h6', 'section', 'article', 'header', 'footer', 'nav', 'aside', 'figure', 'figcaption', 'small', 'sub', 'sup', 'mark', 'code', 'pre', 'dl', 'dt', 'dd', 'caption', 'colgroup', 'col', 'iframe', 'details', 'summary', 'abbr', 'cite', 'del', 'ins'],
  allowedAttributes: {
    a: ['href', 'target', 'rel', 'title'], img: ['src', 'alt', 'width', 'height', 'loading'], iframe: ['src', 'width', 'height', 'title', 'allowfullscreen', 'loading'],
    td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan', 'scope'], col: ['span'], colgroup: ['span'], '*': ['style', 'class', 'id', 'title'],
  },
  allowedStyles: { '*': {
    color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s,.%]+\)$/i, /^[a-z]+$/i], 'background-color': [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s,.%]+\)$/i, /^[a-z]+$/i],
    'text-align': [/^(left|right|center|justify)$/], 'font-size': [/^[\d.]+(px|em|rem|%)$/], 'font-weight': [/^(normal|bold|[1-9]00)$/], 'font-style': [/^(normal|italic)$/],
    'text-decoration': [/^(none|underline|line-through)$/], padding: [/^[\d.\s]+(px|em|rem|%)?(\s[\d.]+(px|em|rem|%)?){0,3}$/], margin: [/^-?[\d.\s]+(px|em|rem|%|auto)?(\s-?[\d.]+(px|em|rem|%|auto)?){0,3}$/],
    border: [/^[\w\s#.(),%-]{1,60}$/], 'border-radius': [/^[\d.\s]+(px|em|rem|%)(\s[\d.]+(px|em|rem|%)){0,3}$/], width: [/^[\d.]+(px|em|rem|%)$/], 'max-width': [/^[\d.]+(px|em|rem|%)$/], height: [/^[\d.]+(px|em|rem)$/],
  } },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'], iframe: ['https'] },
  allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com', 'www.google.com', 'maps.google.com'],
  allowProtocolRelative: false,
  transformTags: RICH.transformTags,
};
function cleanRaw(v) { return sanitizeHtml(String(v || '').slice(0, 100000), RAW); }

const ALIGNS = ['left', 'center', 'right'];
const CELL_TYPES = ['text', 'currency', 'badge', 'dot'];
// A cell is plain text, or { t: text, u: link, n: open in new tab } when it carries a hyperlink.
const CELL_LINK_RE = /^(https?:\/\/[^\s"'<>]+|\/[A-Za-z0-9._\-/?=&%#~+]*|mailto:[^\s"'<>]+|tel:[0-9+()\-\s]+)$/i;
function cleanCell(c) {
  const text = (x) => String(x ?? '').replace(/\u0000/g, '').slice(0, 200).trim();
  if (c && typeof c === 'object') {
    const t = text(c.t), u = String(c.u || '').trim().slice(0, 600);
    return u && CELL_LINK_RE.test(u) && !u.startsWith('//') ? { t, u, n: !!c.n } : t;
  }
  return text(c);
}
function cleanTable(v) {
  const src = v && typeof v === 'object' ? v : {};
  const headers = (Array.isArray(src.headers) ? src.headers : []).slice(0, 12).map((h) => ({
    label: String(h?.label ?? '').slice(0, 80).trim(), sub: String(h?.sub ?? '').slice(0, 60).trim(),
    align: ALIGNS.includes(h?.align) ? h.align : 'left', type: CELL_TYPES.includes(h?.type) ? h.type : 'text',
  }));
  const rows = (Array.isArray(src.rows) ? src.rows : []).slice(0, 300).map((r) => {
    const arr = Array.isArray(r) ? r : [];
    return headers.map((_, i) => cleanCell(arr[i]));
  });
  return { headers, rows };
}

function cleanValue(f, v, path, errors) {
  const label = f.label || f.name;
  const req = (msg) => errors.push({ path, message: msg || `${label} is required` });

  switch (f.type) {
    case 'note':
    case 'manage':
      return undefined;
    case 'checkbox': {
      const on = v === true || v === 'true' || v === 'on' || v === 1;
      if (f.required && !on) req(`Please tick: ${label.length > 60 ? 'the declaration' : label}`);
      return on;
    }
    case 'number': {
      if (isEmpty(v)) { if (f.required) req(); return null; }
      let n = Number(v);
      if (!Number.isFinite(n)) { errors.push({ path, message: `${label} must be a number` }); return null; }
      if (f.min !== undefined && n < f.min) n = f.min;
      if (f.max !== undefined && n > f.max) n = f.max;
      return n;
    }
    case 'date':
    case 'datetime': {
      if (isEmpty(v)) { if (f.required) req(); return null; }
      const d = f.type === 'datetime' ? parseSchoolDateTime(v) : new Date(v);
      if (isNaN(d)) { errors.push({ path, message: `${label} is not a valid date` }); return null; }
      return d;
    }
    case 'select': {
      if (isEmpty(v)) { if (f.required) req(); return ''; }
      if (!optionValues(f.options).includes(String(v))) { errors.push({ path, message: `${label} has an invalid value` }); return ''; }
      return String(v);
    }
    case 'richtext': {
      const s = cleanRich(v);
      if (f.required && !s.replace(/<[^>]*>/g, '').trim()) req();
      return s;
    }
    case 'focus': {
      const s = String(v ?? '').trim();
      if (!s) return '';
      if (!/^\d{1,3}(\.\d+)?,\d{1,3}(\.\d+)?,\d{1,3}(\.\d+)?$/.test(s)) { errors.push({ path, message: `${label} is not valid` }); return ''; }
      const [x, y, z] = s.split(',').map(Number);
      const c = (n, lo, hi) => Math.round(Math.min(hi, Math.max(lo, n)));
      return `${c(x, 0, 100)},${c(y, 0, 100)},${c(z, 100, 200)}`;
    }
    case 'image':
    case 'file': {
      const s = String(v ?? '').trim();
      if (!s) { if (f.required) req(); return ''; }
      if (!FILE_RE.test(s)) { errors.push({ path, message: `${label} must be an uploaded file or a web link` }); return ''; }
      return f.type === 'image' ? normalizeFocus(s) : s;
    }
    case 'images': {
      const arr = Array.isArray(v) ? v : [];
      return arr.map((x) => String(x || '').trim()).filter((x) => FILE_RE.test(x)).map(normalizeFocus).slice(0, 200);
    }
    case 'url': {
      const s = String(v ?? '').trim().slice(0, 600);
      if (!s) { if (f.required) req(); return ''; }
      if (f.webOnly && !/^https?:\/\/[^\s]+$/i.test(s)) { errors.push({ path, message: `${label} must be a full web address starting with https://` }); return ''; }
      if (!isSafeUrl(s)) { errors.push({ path, message: `${label} must start with http://, https://, / , mailto: or tel:` }); return ''; }
      return s;
    }
    case 'email': {
      const s = String(v ?? '').trim().toLowerCase();
      if (!s) { if (f.required) req(); return ''; }
      if (!EMAIL_RE.test(s)) { errors.push({ path, message: `${label} is not a valid email address` }); return ''; }
      return s.slice(0, 200);
    }
    case 'tel': {
      const s = String(v ?? '').trim();
      if (!s) { if (f.required) req(); return ''; }
      if (!TEL_RE.test(s)) { errors.push({ path, message: `${label} is not a valid phone number` }); return ''; }
      return s;
    }
    case 'mobile': {
      // 10-digit Indian mobile number; a leading +91 / 91 / 0 and spaces or dashes are tolerated and removed.
      let s = String(v ?? '').replace(/[\s\-()]/g, '');
      if (!s) { if (f.required) req(); return ''; }
      s = s.replace(/^(\+91|91|0)(?=\d{10}$)/, '');
      if (!/^[6-9]\d{9}$/.test(s)) { errors.push({ path, message: `${label} must be a valid 10-digit Indian mobile number` }); return ''; }
      return s;
    }
    case 'color': {
      const s = String(v ?? '').trim();
      return COLOR_RE.test(s) ? s : '';
    }
    case 'relation': {
      const s = String(v ?? '');
      if (!s) { if (f.required) req(); return null; }
      if (!OID_RE.test(s)) { errors.push({ path, message: `${label} is invalid` }); return null; }
      return s;
    }
    case 'tags': {
      const arr = Array.isArray(v) ? v : String(v || '').split(',');
      return arr.map((x) => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 30);
    }
    case 'list': {
      const arr = Array.isArray(v) ? v.slice(0, f.maxItems || 100) : [];
      if (f.required && arr.length === 0) req();
      return arr.map((item, i) => {
        const r = sanitizeFields(f.of, item || {}, `${path}[${i}]`);
        errors.push(...r.errors);
        return r.data;
      });
    }
    case 'table': return cleanTable(v);
    case 'rawhtml': return cleanRaw(v);
    case 'secret':
      return typeof v === 'string' ? v.trim().slice(0, 2000) : '';
    case 'textarea':
    case 'text':
    default: {
      const max = f.max || (f.type === 'textarea' ? 5000 : 300);
      const s = String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max);
      if (!s && f.required) req();
      return s;
    }
  }
}

// Returns { data, errors }. Only keys present in `input` are validated when partial=true.
export function sanitizeFields(fields, input, basePath = '', { partial = false } = {}) {
  const errors = [];
  const data = {};
  const src = input && typeof input === 'object' ? input : {};
  for (const f of fields) {
    if (f.type === 'manage' || f.type === 'note') continue;
    if (partial && !(f.name in src)) continue;
    const path = basePath ? `${basePath}.${f.name}` : f.name;
    // A field hidden by its showIf (e.g. table options on a text block) can never be "required".
    const hidden = f.showIf && !Object.entries(f.showIf).every(([k, v]) => (Array.isArray(v) ? v.includes(src[k]) : src[k] === v));
    const val = cleanValue(hidden && f.required ? { ...f, required: false } : f, src[f.name], path, errors);
    if (val !== undefined) data[f.name] = val;
  }
  return { data, errors };
}

export function validateOrThrow(fields, input, opts) {
  const { data, errors } = sanitizeFields(fields, input, '', opts);
  if (errors.length) throw new ValidationError(errors);
  return data;
}

// --- page-builder sections ----------------------------------------------------------------------
import { SECTION_TYPES, STYLE_FIELDS, DEFAULT_STYLE } from './sections.js';

export function sanitizeSections(sections) {
  if (!Array.isArray(sections)) throw new ValidationError([{ path: 'sections', message: 'Sections must be a list' }]);
  if (sections.length > 80) throw new ValidationError([{ path: 'sections', message: 'Too many sections on one page (max 80)' }]);
  const errors = [];
  const out = [];
  const seen = new Set();
  sections.forEach((s, i) => {
    const def = SECTION_TYPES[s?.type];
    if (!def) { errors.push({ path: `sections[${i}]`, message: `Unknown section type “${s?.type}”` }); return; }
    const c = sanitizeFields(def.fields, s.content || {}, `sections[${i}].content`);
    const st = sanitizeFields(STYLE_FIELDS, { ...DEFAULT_STYLE, ...(s.style || {}) }, `sections[${i}].style`);
    errors.push(...c.errors.map((e) => ({ ...e, message: `${def.label}: ${e.message}` })), ...st.errors);
    let id = String(s.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (!id || seen.has(id)) id = 'sec_' + Math.random().toString(36).slice(2, 10);
    seen.add(id);
    out.push({ id, type: s.type, visible: s.visible !== false, content: c.data, style: st.data });
  });
  if (errors.length) throw new ValidationError(errors);
  return out;
}

export function sanitizeSeo(seo = {}) {
  const f = [
    { name: 'title', type: 'text', max: 120, label: 'SEO title' },
    { name: 'description', type: 'textarea', max: 200, label: 'SEO description' },
    { name: 'ogImage', type: 'image', label: 'Share image' },
  ];
  return validateOrThrow(f, seo || {});
}
