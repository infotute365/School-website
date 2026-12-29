// Per-device display settings. Breakpoints: Mobile < 640px, Tablet 640–1023px, Desktop ≥ 1024px.
// Settings live in the section style / row / block as plain fields; this module turns them into Tailwind classes.
// Every class is written out in full so Tailwind can find it. Pure module (safe for client components).
export const BREAKPOINTS = { mobile: 639, tablet: 1023 };
export const DEVICE_WIDTHS = { desktop: '100%', tablet: '820px', mobile: '390px' };

const HIDE = { hideDesktop: 'lg:hidden', hideTablet: 'sm:max-lg:hidden', hideMobile: 'max-sm:hidden' };
export const hideClasses = (o = {}) => Object.entries(HIDE).filter(([k]) => o[k]).map(([, c]) => c);
export const hiddenEverywhere = (o = {}) => !!(o.hideDesktop && o.hideTablet && o.hideMobile);

// ---- alignment (text)
const A_M = { left: 'text-left', center: 'text-center', right: 'text-right' };
const A_T = { left: 'sm:text-left', center: 'sm:text-center', right: 'sm:text-right' };
const A_D = { left: 'lg:text-left', center: 'lg:text-center', right: 'lg:text-right' };
export function alignClasses(desktop, tablet, mobile) {
  if (!tablet && !mobile) return null;
  const d = desktop || 'left';
  return [A_M[mobile || d], A_T[tablet || d], A_D[d]];
}
// heading block alignment (needs auto margins too)
const H_M = { left: 'ml-0 mr-auto text-left', center: 'mx-auto text-center', right: 'ml-auto mr-0 text-right' };
const H_T = { left: 'sm:ml-0 sm:mr-auto sm:text-left', center: 'sm:mx-auto sm:text-center', right: 'sm:ml-auto sm:mr-0 sm:text-right' };
const H_D = { left: 'lg:ml-0 lg:mr-auto lg:text-left', center: 'lg:mx-auto lg:text-center', right: 'lg:ml-auto lg:mr-0 lg:text-right' };
export function headingAlign(desktop, tablet, mobile) {
  const d = desktop || 'left';
  return [H_M[mobile || d], H_T[tablet || d], H_D[d]].join(' ');
}

// ---- vertical spacing of a section
const P_M = { sm: 'py-6', md: 'py-10', lg: 'py-16' };
const P_T = { sm: 'sm:py-8', md: 'sm:py-14', lg: 'sm:py-20' };
const P_D = { sm: 'lg:py-10', md: 'lg:py-20', lg: 'lg:py-28' };
export function paddingClasses(desktop, tablet, mobile) {
  if (!tablet && !mobile) return null;
  const d = desktop || 'md';
  return [P_M[mobile || d], P_T[tablet || d], P_D[d]];
}

// ---- content width of a section: '' = same as desktop, normal | narrow | wide | full (edge to edge)
const W_T = { normal: 'sm:max-lg:!max-w-6xl', narrow: 'sm:max-lg:!max-w-3xl', wide: 'sm:max-lg:!max-w-7xl', full: 'sm:max-lg:!max-w-none sm:max-lg:!px-0' };
const W_M = { normal: '', narrow: '', wide: '', full: 'max-sm:!max-w-none max-sm:!px-0' };
export function widthClasses(tablet, mobile) {
  return [W_T[tablet] || '', W_M[mobile] || ''].filter(Boolean);
}

// ---- content scale (CSS zoom): '' | 90 | 110
const Z_M = { 90: 'max-sm:[zoom:0.9]', 110: 'max-sm:[zoom:1.1]' };
const Z_T = { 90: 'sm:max-lg:[zoom:0.9]', 110: 'sm:max-lg:[zoom:1.1]' };
export const scaleClasses = (tablet, mobile) => [Z_T[tablet], Z_M[mobile]].filter(Boolean);

/** Everything a section wrapper needs. */
export function sectionScreen(st = {}) {
  return {
    hide: hideClasses(st),
    pad: paddingClasses(st.paddingY, st.paddingYTablet, st.paddingYMobile),
    align: alignClasses(st.align, st.alignTablet, st.alignMobile),
    width: widthClasses(st.widthTablet, st.widthMobile),
    scale: scaleClasses(st.scaleTablet, st.scaleMobile),
    headAlign: st.alignTablet || st.alignMobile ? headingAlign(st.align, st.alignTablet, st.alignMobile) : null,
  };
}

// ---- rows: columns per device
const MOB = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };
const TAB = { 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4' };
const LG = {
  '1': 'lg:grid-cols-1', '2': 'lg:grid-cols-2', '3': 'lg:grid-cols-3', '4': 'lg:grid-cols-4',
  '2-1': 'lg:grid-cols-[2fr_1fr]', '1-2': 'lg:grid-cols-[1fr_2fr]', '1-2-1': 'lg:grid-cols-[1fr_2fr_1fr]',
};
const SM = {
  '1': 'sm:grid-cols-1', '2': 'sm:grid-cols-2', '3': 'sm:grid-cols-3', '4': 'sm:grid-cols-4',
  '2-1': 'sm:grid-cols-[2fr_1fr]', '1-2': 'sm:grid-cols-[1fr_2fr]', '1-2-1': 'sm:grid-cols-[1fr_2fr_1fr]',
};
const ORDER = ['max-sm:order-1', 'max-sm:order-2', 'max-sm:order-3', 'max-sm:order-4'];

export const rowHasScreens = (r = {}) => !!(r.colsTablet || r.colsMobile);
/** Grid classes when the row sets its own columns per device; null = use the default responsive grid. */
export function rowGrid(r = {}) {
  if (!rowHasScreens(r)) return null;
  const layout = r.layout || '1';
  return [MOB[r.colsMobile] || 'grid-cols-1', r.colsTablet ? `${TAB[r.colsTablet] || TAB[2]} ${LG[layout] || LG['1']}` : SM[layout] || SM['1']];
}
/** Class that reverses the column order on mobile (column index k of n). */
export const reverseClass = (r, k, n) => (r?.reverseMobile && n > 1 ? ORDER[n - 1 - k] || '' : '');

/** Wrapper classes for a block (hide + align per device + full-width buttons on mobile). */
export function blockScreen(b = {}) {
  const out = [...hideClasses(b)];
  const a = alignClasses('', b.alignTablet, b.alignMobile);
  if (a) out.push(...[b.alignMobile && A_M[b.alignMobile], b.alignTablet && A_T[b.alignTablet]].filter(Boolean));
  if (b.btnFullMobile) out.push('max-sm:[&_a]:flex max-sm:[&_a]:w-full max-sm:[&_a]:justify-center');
  return out;
}

// ---- hero: frame height per device (only used when the hero sets its own)
const HF_M = { wide: 'max-sm:!min-h-[340px]', standard: 'max-sm:!min-h-[420px]', tall: 'max-sm:!min-h-[500px]' };
const HF_T = { wide: 'sm:max-lg:!min-h-[400px]', standard: 'sm:max-lg:!min-h-[480px]', tall: 'sm:max-lg:!min-h-[560px]' };
const HFX_M = { wide: 'max-sm:!h-[340px]', standard: 'max-sm:!h-[420px]', tall: 'max-sm:!h-[500px]' };
const HFX_T = { wide: 'sm:max-lg:!h-[400px]', standard: 'sm:max-lg:!h-[480px]', tall: 'sm:max-lg:!h-[560px]' };
/** fixed = slider/contained variants use a fixed height; split/full use a minimum height. */
export function heroFrameClasses(c = {}, fixed) {
  const out = [];
  if (c.frameTablet) out.push((fixed ? HFX_T : HF_T)[c.frameTablet], fixed && HF_T[c.frameTablet]);
  if (c.frameMobile) out.push((fixed ? HFX_M : HF_M)[c.frameMobile], fixed && HF_M[c.frameMobile]);
  return out.filter(Boolean);
}

// ---- field definitions (shared by the editor forms)
const SAME = ['', 'Same as desktop'];
const ALIGNS = [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']];
const PADS = [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']];
const WIDTHS = [['normal', 'Normal'], ['narrow', 'Narrow'], ['wide', 'Wide'], ['full', 'Full (edge to edge)']];
const SCALES = [['90', 'Smaller (90%)'], ['110', 'Larger (110%)']];

export const SECTION_SCREEN_FIELDS = [
  { name: 'screensNote', type: 'note', label: 'Screens: show / hide and adjust per device (Mobile < 640 px · Tablet 640–1023 px · Desktop 1024 px+)' },
  { name: 'hideDesktop', label: 'Hide on desktop', type: 'checkbox' },
  { name: 'hideTablet', label: 'Hide on tablet', type: 'checkbox' },
  { name: 'hideMobile', label: 'Hide on mobile', type: 'checkbox' },
  { name: 'paddingYTablet', label: 'Tablet: vertical spacing', type: 'select', options: [SAME, ...PADS] },
  { name: 'paddingYMobile', label: 'Mobile: vertical spacing', type: 'select', options: [SAME, ...PADS] },
  { name: 'alignTablet', label: 'Tablet: text alignment', type: 'select', options: [SAME, ...ALIGNS] },
  { name: 'alignMobile', label: 'Mobile: text alignment', type: 'select', options: [SAME, ...ALIGNS] },
  { name: 'widthTablet', label: 'Tablet: content width', type: 'select', options: [SAME, ...WIDTHS] },
  { name: 'widthMobile', label: 'Mobile: content width', type: 'select', options: [SAME, ['full', 'Full (edge to edge)']] },
  { name: 'scaleTablet', label: 'Tablet: text and content size', type: 'select', options: [SAME, ...SCALES] },
  { name: 'scaleMobile', label: 'Mobile: text and content size', type: 'select', options: [SAME, ...SCALES] },
];

const COLS = [SAME, ['1', '1 column'], ['2', '2 columns'], ['3', '3 columns'], ['4', '4 columns']];
export const ROW_SCREEN_FIELDS = [
  { name: 'colsTablet', label: 'Tablet: columns', type: 'select', options: COLS },
  { name: 'colsMobile', label: 'Mobile: columns', type: 'select', options: [SAME, ['1', '1 column (stacked)'], ['2', '2 columns'], ['3', '3 columns']] },
  { name: 'reverseMobile', label: 'Mobile: reverse the column order (last column first)', type: 'checkbox' },
  { name: 'hideDesktop', label: 'Hide this row on desktop', type: 'checkbox' },
  { name: 'hideTablet', label: 'Hide this row on tablet', type: 'checkbox' },
  { name: 'hideMobile', label: 'Hide this row on mobile', type: 'checkbox' },
];

export const BLOCK_SCREEN_FIELDS = [
  { name: 'hideDesktop', label: 'Hide on desktop', type: 'checkbox' },
  { name: 'hideTablet', label: 'Hide on tablet', type: 'checkbox' },
  { name: 'hideMobile', label: 'Hide on mobile', type: 'checkbox' },
  { name: 'alignTablet', label: 'Tablet: text alignment', type: 'select', options: [SAME, ...ALIGNS] },
  { name: 'alignMobile', label: 'Mobile: text alignment', type: 'select', options: [SAME, ...ALIGNS] },
  { name: 'btnFullMobile', label: 'Mobile: make buttons full width', type: 'checkbox' },
];

export const HERO_SCREEN_FIELDS = [
  { name: 'frameTablet', label: 'Tablet: banner height', type: 'select', options: [['', 'Same as desktop'], ['wide', 'Wide (shorter)'], ['standard', 'Standard'], ['tall', 'Tall']] },
  { name: 'frameMobile', label: 'Mobile: banner height', type: 'select', options: [['', 'Same as desktop'], ['wide', 'Wide (shorter)'], ['standard', 'Standard'], ['tall', 'Tall']] },
];
