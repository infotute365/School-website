// Client-safe theme engine. The Tailwind palette names are historical:
//   navy = the brand's PRIMARY colour (blue by default), gold = the ACCENT colour (green by default).
// Colours are CSS variables holding "r g b" channels so Tailwind opacity modifiers keep working.

export const DEFAULT_PRIMARY = '#14397a'; // anchors the 800 step
export const DEFAULT_ACCENT = '#12b76a';  // anchors the 500 step

export const PRESETS = {
  'blue-green': { label: 'Blue & Green', primary: '#14397a', accent: '#12b76a' },
  'navy-gold': { label: 'Navy & Gold', primary: '#172554', accent: '#d4a017' },
  'plum-teal': { label: 'Plum & Teal', primary: '#4a1d6b', accent: '#14b8a6' },
  'forest-amber': { label: 'Forest & Amber', primary: '#14532d', accent: '#f59e0b' },
  'maroon-sky': { label: 'Maroon & Sky', primary: '#7f1d1d', accent: '#0ea5e9' },
};

const SERIF_GEORGIA = 'Georgia, Cambria, "Times New Roman", serif';
const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const FONTS = {
  georgia: { label: 'Georgia (classic serif)', stack: SERIF_GEORGIA },
  palatino: { label: 'Palatino (book serif)', stack: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif' },
  system: { label: 'System sans-serif', stack: SANS },
  trebuchet: { label: 'Trebuchet (friendly sans)', stack: '"Trebuchet MS", "Segoe UI", Tahoma, Arial, sans-serif' },
  verdana: { label: 'Verdana (wide sans)', stack: 'Verdana, Geneva, "DejaVu Sans", sans-serif' },
};

export const RADII = {
  sharp: { label: 'Sharp', md: '0px', lg: '0px', xl: '2px', '2xl': '4px' },
  rounded: { label: 'Rounded (default)', md: '0.375rem', lg: '0.5rem', xl: '0.75rem', '2xl': '1rem' },
  round: { label: 'Extra round', md: '0.5rem', lg: '0.875rem', xl: '1.25rem', '2xl': '1.75rem' },
};

export const HEADER_STYLES = {
  classic: { label: 'Classic three-tier (contact bar, logo row, blue menu bar)' },
  compact: { label: 'Compact single row (logo, menu and Apply button in one line)' },
  centered: { label: 'Centred logo with the menu underneath' },
};
export const HERO_STYLES = {
  classic: { label: 'Classic – slider with Notice Board beside it' },
  overlay: { label: 'A · Photo overlay + floating “Latest Notices” card' },
  split: { label: 'B · Split: dark slider + separate notice panel' },
  tabs: { label: 'C · Photo hero + tabbed notice card' },
};
export const HERO_LOOKS = {
  clear: { label: 'Clear photo, caption at the bottom (recommended)' },
  classic: { label: 'Classic – dark overlay with text over the photo' },
};
export const HERO_FRAMES = {
  wide: { label: 'Wide 21:9 (shorter slide, crops more)' },
  standard: { label: 'Standard 16:9 (default)' },
  tall: { label: 'Tall 4:3 (taller slide, shows more of the photo)' },
};
/** Hero look + frame height: per-hero value wins, then the theme, then the defaults. */
export function resolveHeroLook(c = {}, t = {}) {
  const look = HERO_LOOKS[c.look] ? c.look : HERO_LOOKS[t.heroLook] ? t.heroLook : 'clear';
  const frame = HERO_FRAMES[c.frame] ? c.frame : HERO_FRAMES[t.heroFrame] ? t.heroFrame : 'standard';
  return { look, frame };
}
/** Banner focus "x,y,zoom" (percent, percent, 100-200) with safe fallbacks. */
export function parseFocus(v) {
  const [x, y, z] = String(v || '').split(',').map(Number);
  const c = (n, lo, hi, d) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d);
  return { x: c(x, 0, 100, 50), y: c(y, 0, 100, 50), zoom: c(z, 100, 200, 100) };
}
export const HEADER_DEFAULTS = { headerStyle: 'classic', headerSticky: true, headerTopBar: true, headerSearch: true, headerCta: true, headerCtaText: 'Apply Now', headerCtaLink: '/admission-enquiry' };

/** Header options with safe fallbacks (older saved themes have none of them). */
export function resolveHeader(t = {}) {
  const on = (k) => (t[k] === undefined ? HEADER_DEFAULTS[k] : !!t[k]);
  return {
    style: HEADER_STYLES[t.headerStyle] ? t.headerStyle : 'classic',
    sticky: on('headerSticky'), topBar: on('headerTopBar'), search: on('headerSearch'), cta: on('headerCta'),
    ctaText: t.headerCtaText === undefined ? HEADER_DEFAULTS.headerCtaText : String(t.headerCtaText || '').slice(0, 30),
    ctaLink: String(t.headerCtaLink || HEADER_DEFAULTS.headerCtaLink),
  };
}

export const THEME_DEFAULTS = { heroStyle: 'classic', heroLook: 'clear', heroFrame: 'standard', preset: 'blue-green', primary: DEFAULT_PRIMARY, accent: DEFAULT_ACCENT, headingFont: 'georgia', bodyFont: 'system', radius: 'rounded', ...HEADER_DEFAULTS };

const HEX = /^#[0-9a-fA-F]{6}$/;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, s, l];
}
function fromHsl([h, s, l]) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

// How far each step sits from the anchor colour (positive = towards white, negative = towards black).
const STEPS = {
  primary: { anchor: 800, t: { 50: 0.96, 100: 0.92, 200: 0.84, 300: 0.7, 400: 0.52, 500: 0.34, 600: 0.2, 700: 0.1, 800: 0, 900: -0.28, 950: -0.52 } },
  accent: { anchor: 500, t: { 50: 0.92, 100: 0.82, 200: 0.65, 300: 0.45, 400: 0.22, 500: 0, 600: -0.18, 700: -0.34, 800: -0.46, 900: -0.58, 950: -0.7 } },
};

/** 11-step scale (50…950) as {step: '#rrggbb'} built around one chosen colour. */
export function scale(base, role = 'primary') {
  const [h, s, l] = toHsl(rgb(HEX.test(base) ? base : role === 'primary' ? DEFAULT_PRIMARY : DEFAULT_ACCENT));
  const out = {};
  for (const [step, t] of Object.entries(STEPS[role].t)) {
    // Lighter steps move lightness towards 1, darker ones towards 0; saturation eases off at the extremes.
    const L = t >= 0 ? l + (1 - l) * t : l * (1 + t);
    const S = Math.min(1, s * (t >= 0 ? 1 - 0.25 * t * t : 1 + 0.05 * t));
    out[step] = hex(fromHsl([h, S, L]));
  }
  return out;
}

/** Resolve a stored theme document to concrete values (unknown/invalid values fall back to defaults). */
export function resolveTheme(t = {}) {
  const preset = PRESETS[t.preset] ? t.preset : t.preset === 'custom' ? 'custom' : 'blue-green';
  const p = PRESETS[preset];
  return {
    preset,
    primary: preset === 'custom' ? (HEX.test(t.primary) ? t.primary : DEFAULT_PRIMARY) : p.primary,
    accent: preset === 'custom' ? (HEX.test(t.accent) ? t.accent : DEFAULT_ACCENT) : p.accent,
    headingFont: FONTS[t.headingFont] ? t.headingFont : 'georgia',
    bodyFont: FONTS[t.bodyFont] ? t.bodyFont : 'system',
    radius: RADII[t.radius] ? t.radius : 'rounded',
  };
}

export const isDefaultTheme = (t) => {
  const r = resolveTheme(t);
  return r.primary.toLowerCase() === DEFAULT_PRIMARY && r.accent.toLowerCase() === DEFAULT_ACCENT && r.headingFont === 'georgia' && r.bodyFont === 'system' && r.radius === 'rounded';
};

/** CSS custom properties for a theme, as an object. Only values that differ from the stylesheet defaults are emitted. */
export function themeVars(theme, { all = false } = {}) {
  const r = resolveTheme(theme);
  const v = {};
  if (all || r.primary.toLowerCase() !== DEFAULT_PRIMARY) for (const [k, h] of Object.entries(scale(r.primary, 'primary'))) v[`--c-navy-${k}`] = rgb(h).join(' ');
  if (all || r.accent.toLowerCase() !== DEFAULT_ACCENT) for (const [k, h] of Object.entries(scale(r.accent, 'accent'))) v[`--c-gold-${k}`] = rgb(h).join(' ');
  if (all || r.headingFont !== 'georgia') v['--font-heading'] = FONTS[r.headingFont].stack;
  if (all || r.bodyFont !== 'system') v['--font-body'] = FONTS[r.bodyFont].stack;
  if (all || r.radius !== 'rounded') for (const k of ['md', 'lg', 'xl', '2xl']) v[`--r-${k}`] = RADII[r.radius][k];
  return v;
}

/** A `:root{…}` rule for the <style> tag. Every value comes from validated enums/hex, never raw input. */
export function themeCss(theme) {
  const v = themeVars(theme);
  const body = Object.entries(v).map(([k, val]) => `${k}:${val}`).join(';');
  return body ? `:root{${body}}` : '';
}
