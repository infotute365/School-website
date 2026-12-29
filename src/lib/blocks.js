import { ROW_SCREEN_FIELDS, BLOCK_SCREEN_FIELDS } from './screens.js';
// Field definitions for the Container → Row → Column → Block layout builder.
// Blocks are stored as plain objects: { kind, …fields }. Only the fields relevant to `kind` are shown in the editor.

const is = (...kinds) => ({ kind: kinds.length === 1 ? kinds[0] : kinds });

export const BLOCK_KINDS = [
  ['text', 'Text'], ['heading', 'Heading'], ['image', 'Image'], ['button', 'Button'], ['table', 'Table'],
  ['alert', 'Alert banner'], ['infoCards', 'Info cards'], ['rules', 'Rules / bullet list'], ['html', 'Raw HTML'], ['section', 'Home section (live data)'],
];

// Home sections that can be placed inside a column. Full-width ones (hero, news + events, CTA, map) are not offered.
export const EMBED_SECTIONS = [
  ['notices', 'Latest notices'], ['tenders', 'Latest tenders'], ['vacancies', 'Current openings (careers)'], ['events', 'Upcoming events'], ['news', 'Latest news & activities'],
  ['calendar', 'Academic calendar'], ['awards', 'Awards & achievements'], ['toppers', 'Toppers & achievements'], ['teachers', 'Teacher highlights'],
  ['galleryFeatured', 'Featured gallery'], ['facebook', 'Facebook feed'], ['messages', 'Leadership messages'],
];
const KIND_LABEL = Object.fromEntries(BLOCK_KINDS);

export const TABLE_STYLES = [['gradient', 'A · Gradient header'], ['minimal', 'B · Minimal lines'], ['grid', 'C · Bordered grid'], ['cards', 'D · Row cards']];
export const TABLE_CELL_TYPES = [['text', 'Text'], ['currency', '₹ Amount'], ['badge', 'Badge pill'], ['dot', 'Colour dot + text']];
export const ALERT_TONES = [['warning', 'Warning (orange)'], ['info', 'Information (blue)'], ['success', 'Success (green)'], ['danger', 'Important (red)']];

export const defaultTable = () => ({
  headers: [{ label: 'Class', sub: '', align: 'left', type: 'dot' }, { label: 'Fees', sub: '(per term)', align: 'center', type: 'currency' }, { label: 'Period', sub: '', align: 'center', type: 'badge' }],
  rows: [['KG', '9150', '3 Months'], ['I - III', '3630', '3 Months']],
});

export const BLOCK_FIELDS = [
  { name: 'kind', label: 'Block type', type: 'select', required: true, options: BLOCK_KINDS },
  { name: 'body', label: 'Text', type: 'richtext', showIf: is('text') },
  { name: 'heading', label: 'Heading text', type: 'text', max: 200, showIf: is('heading') },
  { name: 'level', label: 'Heading size', type: 'select', required: true, options: [['h2', 'Large'], ['h3', 'Medium'], ['h4', 'Small']], showIf: is('heading') },
  { name: 'image', label: 'Image', type: 'image', showIf: is('image') },
  { name: 'alt', label: 'Image description (for accessibility)', type: 'text', max: 200, showIf: is('image') },
  { name: 'caption', label: 'Caption', type: 'text', max: 200, showIf: is('image') },
  { name: 'link', label: 'Link when clicked (optional)', type: 'url', showIf: is('image') },
  { name: 'buttonText', label: 'Button text', type: 'text', max: 60, showIf: is('button') },
  { name: 'buttonLink', label: 'Button link', type: 'url', showIf: is('button') },
  { name: 'buttonStyle', label: 'Button style', type: 'select', required: true, options: [['primary', 'Blue'], ['gold', 'Green'], ['outline', 'Outline']], showIf: is('button') },
  { name: 'tableTitle', label: 'Table title (optional)', type: 'text', max: 160, showIf: is('table') },
  { name: 'tableSubtitle', label: 'Small text beside the title', type: 'text', max: 100, showIf: is('table') },
  { name: 'table', label: 'Table', type: 'table', default: defaultTable, showIf: is('table') },
  { name: 'tableStyle', label: 'Table style', type: 'select', required: true, options: TABLE_STYLES, showIf: is('table') },
  { name: 'zebra', label: 'Alternate row shading', type: 'checkbox', showIf: is('table') },
  { name: 'footLeft', label: 'Footer note (left)', type: 'text', max: 200, showIf: is('table') },
  { name: 'footRight', label: 'Footer note (right)', type: 'text', max: 100, showIf: is('table') },
  { name: 'alertTone', label: 'Colour', type: 'select', required: true, options: ALERT_TONES, showIf: is('alert') },
  { name: 'alertTitle', label: 'Bold line', type: 'text', max: 200, showIf: is('alert') },
  { name: 'alertText', label: 'Smaller line (optional)', type: 'text', max: 400, showIf: is('alert') },
  { name: 'cards', label: 'Cards', type: 'list', itemLabel: 'label', itemNoun: 'card', maxItems: 8, showIf: is('infoCards'), of: [
    { name: 'icon', label: 'Icon (emoji)', type: 'text', max: 4 }, { name: 'label', label: 'Small label', type: 'text', max: 60 },
    { name: 'value', label: 'Main text', type: 'text', max: 100 }, { name: 'sub', label: 'Line below', type: 'text', max: 120 },
    { name: 'tone', label: 'Icon colour', type: 'select', required: true, options: [['blue', 'Blue'], ['green', 'Green'], ['red', 'Red'], ['amber', 'Amber'], ['purple', 'Purple']] }] },
  { name: 'rulesTitle', label: 'Title', type: 'text', max: 160, showIf: is('rules') },
  { name: 'rulesCols', label: 'Columns', type: 'select', required: true, options: [['1', 'One'], ['2', 'Two']], showIf: is('rules') },
  { name: 'rules', label: 'Points', type: 'list', itemLabel: 'text', itemNoun: 'point', maxItems: 40, showIf: is('rules'), of: [{ name: 'text', label: 'Text', type: 'textarea', rows: 2, max: 400 }] },
  { name: 'sectionType', label: 'Which home section', type: 'select', required: true, options: EMBED_SECTIONS, showIf: is('section'), help: 'Shows the real, live content (it updates by itself). Manage the items under their own menu in the admin panel.' },
  { name: 'sectionTitle', label: 'Heading above it (leave empty for the default heading)', type: 'text', max: 120, showIf: is('section') },
  { name: 'sectionLimit', label: 'How many items (leave empty for the default)', type: 'number', min: 1, max: 12, showIf: is('section') },
  { name: 'sectionLayout', label: 'Layout inside the column', type: 'select', options: [['compact', 'Compact list (fits narrow columns)'], ['full', 'Full cards (best in wide columns)']], showIf: is('section'), help: 'Compact applies to events, news and teachers; other sections already suit any width.' },
  { name: 'sectionHideMore', label: 'Hide the “View all” button', type: 'checkbox', showIf: is('section') },
  { name: 'screensNote', type: 'note', label: 'Screens (Desktop · Tablet · Mobile)' },
  ...BLOCK_SCREEN_FIELDS,
  { name: 'html', label: 'HTML code', type: 'rawhtml', showIf: is('html'), help: 'Scripts, forms and event handlers are removed when you save. Plain markup, styles, tables and YouTube / Google Maps / Vimeo embeds are allowed.' },
];

const blockTitle = (b) => {
  const k = KIND_LABEL[b?.kind] || 'Block';
  const hint = (b?.kind === 'section' && (EMBED_SECTIONS.find(([k]) => k === b.sectionType) || [])[1]) || b?.heading || b?.tableTitle || b?.alertTitle || b?.buttonText || b?.rulesTitle || '';
  return hint ? `${k}: ${hint}` : k;
};

export const ROW_LAYOUTS = [
  ['1', '1 column (full width)'], ['2', '2 equal columns'], ['3', '3 equal columns'], ['4', '4 equal columns'],
  ['2-1', '2 columns: wide + narrow (⅔ / ⅓)'], ['1-2', '2 columns: narrow + wide (⅓ / ⅔)'], ['1-2-1', '3 columns: ¼ / ½ / ¼'],
];
const COLS = { '1': 1, '2': 2, '3': 3, '4': 4, '2-1': 2, '1-2': 2, '1-2-1': 3 };
export const columnCount = (layout) => COLS[layout] || 1;
const layoutsWith = (n) => ROW_LAYOUTS.map(([k]) => k).filter((k) => COLS[k] >= n);

const colField = (n) => ({
  name: `col${n}`, label: `Column ${n} — blocks`, type: 'list', itemLabel: blockTitle, itemNoun: 'block', maxItems: 20, of: BLOCK_FIELDS,
  ...(n > 1 ? { showIf: { layout: layoutsWith(n) } } : {}),
});

export const ROW_FIELDS = [
  { name: 'layout', label: 'Row layout', type: 'select', required: true, options: ROW_LAYOUTS },
  { name: 'gap', label: 'Space between columns', type: 'select', required: true, options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] },
  { name: 'valign', label: 'Vertical alignment', type: 'select', required: true, options: [['start', 'Top'], ['center', 'Middle'], ['stretch', 'Stretch to equal height']] },
  { name: 'screensNote', type: 'note', label: 'Screens (Desktop · Tablet · Mobile)' },
  ...ROW_SCREEN_FIELDS,
  colField(1), colField(2), colField(3), colField(4),
];

export const containerFields = (sectionHead) => [
  ...sectionHead,
  { name: 'boxed', label: 'Show content inside a card (white box with shadow)', type: 'checkbox' },
  { name: 'rows', label: 'Rows', type: 'list', itemLabel: (r) => `Row · ${(ROW_LAYOUTS.find(([k]) => k === r?.layout) || [])[1] || 'layout'}`, itemNoun: 'row', maxItems: 30, of: ROW_FIELDS },
];

const text = (body) => ({ kind: 'text', body, heading: '', level: 'h2', image: '', alt: '', caption: '', link: '', buttonText: '', buttonLink: '', buttonStyle: 'primary', tableTitle: '', tableSubtitle: '', tableStyle: 'gradient', zebra: true, footLeft: '', footRight: '', alertTone: 'warning', alertTitle: '', alertText: '', sectionType: 'notices', sectionTitle: '', sectionLimit: '', sectionLayout: 'compact', sectionHideMore: false, cards: [], rulesTitle: '', rulesCols: '2', rules: [], html: '' });
export const containerDefaults = () => ({
  eyebrow: '', title: '', subtitle: '', boxed: false,
  rows: [{ layout: '2', gap: 'md', valign: 'start', col1: [text('<p>Write something in the first column.</p>')], col2: [text('<p>…and something in the second.</p>')], col3: [], col4: [] }],
});
