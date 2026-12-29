import { SECTION_SCREEN_FIELDS, HERO_SCREEN_FIELDS } from './screens.js';
// Client-safe registry of page-builder section types. Used by the editor UI, the renderer
// and by the server to validate / sanitise whatever an administrator saves.
import { uid } from './utils.js';
import { containerFields, containerDefaults } from './blocks.js';

const buttonFields = [
  { name: 'buttonText', label: 'Button text', type: 'text', max: 60 },
  { name: 'buttonLink', label: 'Button link', type: 'url' },
];

export const STYLE_FIELDS = [
  { name: 'bg', label: 'Background', type: 'select', options: [['white', 'White'], ['soft', 'Soft grey'], ['navy', 'Blue (dark)'], ['gold', 'Green'], ['custom', 'Custom colour']] },
  { name: 'customBg', label: 'Custom background colour', type: 'color', showIf: { bg: 'custom' } },
  { name: 'align', label: 'Text alignment', type: 'select', options: [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']] },
  { name: 'paddingY', label: 'Vertical spacing', type: 'select', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] },
  { name: 'width', label: 'Content width', type: 'select', options: [['normal', 'Normal'], ['narrow', 'Narrow'], ['wide', 'Full width']] },
  ...SECTION_SCREEN_FIELDS,
];

export const DEFAULT_STYLE = { bg: 'white', customBg: '#ffffff', align: 'left', paddingY: 'md', width: 'normal' };

const sectionHead = [
  { name: 'eyebrow', label: 'Small label above heading', type: 'text', max: 60 },
  { name: 'title', label: 'Heading', type: 'text', max: 160 },
  { name: 'subtitle', label: 'Sub-heading', type: 'textarea', rows: 2, max: 400 },
];

export const SECTION_TYPES = {
  hero: {
    label: 'Hero banner slider', group: 'Home sections', dynamic: ['banners', 'notices'],
    help: 'Slides come from Banner / Slider management. Use “Manage banners” to add, replace, reorder or hide slides.',
    fields: [
      { name: 'design', label: 'Hero design', type: 'select', options: [['', 'Use the site default (Theme settings)'], ['classic', 'Classic – slider + Notice Board'], ['overlay', 'A · Photo overlay + floating notice card'], ['split', 'B · Split slider + notice panel'], ['tabs', 'C · Photo hero + tabbed notice card']] },
      { name: 'look', label: 'Banner look', type: 'select', options: [['', 'Use the site default (Theme settings)'], ['clear', 'Clear photo, caption at the bottom'], ['classic', 'Classic dark overlay']] },
      { name: 'frame', label: 'Frame height', type: 'select', options: [['', 'Use the site default (Theme settings)'], ['wide', 'Wide 21:9'], ['standard', 'Standard 16:9'], ['tall', 'Tall 4:3']] },
      ...HERO_SCREEN_FIELDS,
      { name: 'withNotices', label: 'Show the Notice Board beside the slider', type: 'checkbox' },
      { name: 'noticeTone', label: 'Notice card colour (designs A and B)', type: 'select', options: [['', 'Automatic'], ['blue', 'Brand blue'], ['green', 'Brand green']] },
      { name: 'showArrows', label: 'Show previous / next arrows', type: 'checkbox' },
      { name: 'showDots', label: 'Show slide dots', type: 'checkbox' },
      { name: 'showCounter', label: 'Show slide counter (02 / 05)', type: 'checkbox' },
      { name: 'autoplay', label: 'Auto-play slides', type: 'checkbox' },
      { name: 'interval', label: 'Seconds per slide', type: 'number', min: 3, max: 20 },
      { name: 'overlay', label: 'Image overlay', type: 'select', options: [['dark', 'Dark (best for text)'], ['light', 'Light'], ['none', 'None']] },
      { name: 'manageBanners', label: 'Banners', type: 'manage', resource: 'banners', buttonLabel: 'Manage banners' },
    ],
    defaults: { design: '', look: '', frame: '', withNotices: true, noticeTone: '', showArrows: true, showDots: true, showCounter: true, autoplay: true, interval: 6, overlay: 'dark' },
    style: { bg: 'navy', paddingY: 'sm', width: 'wide' },
  },
  welcome: {
    label: 'Welcome section', group: 'Home sections',
    fields: [...sectionHead, { name: 'body', label: 'Text', type: 'richtext' }, { name: 'image', label: 'Image', type: 'image' },
      { name: 'imageSide', label: 'Image position', type: 'select', options: [['right', 'Right'], ['left', 'Left']] }, ...buttonFields],
    defaults: { eyebrow: 'Welcome', title: 'Welcome to Our School', subtitle: '', body: '<p>Write a warm welcome for parents and students here.</p>', image: '', imageSide: 'right', buttonText: 'Read more', buttonLink: '/about' },
  },
  messages: {
    label: 'Leadership messages', group: 'Home sections', dynamic: ['messages'],
    help: 'Leaders are added, edited and ordered under Leadership messages in the admin panel (use “Show on the homepage” per leader).',
    fields: [...sectionHead, { name: 'limit', label: 'Maximum leaders to show', type: 'number', min: 1, max: 12 }],
    defaults: { eyebrow: 'From the desk', title: 'Leadership Messages', subtitle: '', limit: 6 },
    style: { bg: 'soft' },
  },
  stats: {
    label: 'Achievements & statistics', group: 'Home sections',
    fields: [...sectionHead, { name: 'items', label: 'Statistics', type: 'list', itemLabel: 'value', of: [
      { name: 'value', label: 'Number / value', type: 'text', max: 20 }, { name: 'label', label: 'Label', type: 'text', max: 60 }, { name: 'icon', label: 'Icon (emoji)', type: 'text', max: 4 }] }],
    defaults: { eyebrow: 'Our achievements', title: 'Numbers that speak', items: [{ value: '1500+', label: 'Students', icon: '🎓' }, { value: '90+', label: 'Teachers', icon: '👩‍🏫' }, { value: '25', label: 'Years of excellence', icon: '🏆' }, { value: '100%', label: 'Board results', icon: '📈' }] },
    style: { bg: 'navy', align: 'center' },
  },
  newsEvents: {
    label: 'News + Upcoming events (side by side)', group: 'Home sections', dynamic: ['news', 'events'],
    help: 'Stories come from News & activities and events from Events. The Notice Board is shown next to the banner slider.',
    fields: [{ name: 'newsTitle', label: 'News column title', type: 'text', max: 60 }, { name: 'eventTitle', label: 'Events column title', type: 'text', max: 60 },
      { name: 'newsLimit', label: 'How many news stories', type: 'number', min: 2, max: 8 }, { name: 'eventLimit', label: 'How many events', type: 'number', min: 2, max: 8 }],
    defaults: { newsTitle: 'Latest News', eventTitle: 'Upcoming Events', newsLimit: 3, eventLimit: 4 },
    style: { bg: 'soft', paddingY: 'sm' },
  },
  quickLinks: {
    label: 'Quick links (icon tiles)', group: 'Home sections',
    fields: [{ name: 'items', label: 'Tiles', type: 'list', itemLabel: 'label', of: [
      { name: 'icon', label: 'Icon (emoji)', type: 'text', max: 4 }, { name: 'label', label: 'Label', type: 'text', max: 40 }, { name: 'link', label: 'Link', type: 'url' }] }],
    defaults: { items: [{ icon: '🎓', label: 'Admissions', link: '/admission-information' }, { icon: '📌', label: 'Notice Board', link: '/notices' }, { icon: '📅', label: 'Academic Calendar', link: '/academic-calendar' }, { icon: '📑', label: 'Mandatory Documents', link: '/documents' }, { icon: '🗓️', label: 'Events', link: '/events' }, { icon: '☎️', label: 'Contact Us', link: '/contact' }] },
    style: { paddingY: 'sm', align: 'center' },
  },
  notices: {
    label: 'Latest notices', group: 'Home sections', dynamic: ['notices'],
    fields: [...sectionHead, { name: 'limit', label: 'How many notices', type: 'number', min: 3, max: 12 }],
    defaults: { eyebrow: 'Notice board', title: 'Latest Notices', limit: 6 },
  },
  tenders: {
    label: 'Latest tenders', group: 'Home sections', dynamic: ['tenders'],
    fields: [...sectionHead, { name: 'limit', label: 'How many tenders', type: 'number', min: 2, max: 8 }],
    defaults: { eyebrow: 'Tenders', title: 'Open Tenders', limit: 4 },
  },
  vacancies: {
    label: 'Current openings (careers)', group: 'Home sections', dynamic: ['vacancies'],
    fields: [...sectionHead, { name: 'limit', label: 'How many vacancies', type: 'number', min: 2, max: 8 }],
    defaults: { eyebrow: 'Careers', title: 'Current Openings', limit: 4 },
  },
  events: {
    label: 'Upcoming events', group: 'Home sections', dynamic: ['events'],
    fields: [...sectionHead, { name: 'limit', label: 'How many events', type: 'number', min: 2, max: 9 }],
    defaults: { eyebrow: 'Mark your calendar', title: 'Upcoming Events', limit: 3 },
    style: { bg: 'soft' },
  },
  news: {
    label: 'Latest news & activities', group: 'Home sections', dynamic: ['news'],
    fields: [...sectionHead, { name: 'limit', label: 'How many stories', type: 'number', min: 2, max: 9 }],
    defaults: { eyebrow: 'Happenings', title: 'News & Activities', limit: 3 },
  },
  galleryFeatured: {
    label: 'Featured gallery', group: 'Home sections', dynamic: ['gallery'],
    fields: [...sectionHead, { name: 'limit', label: 'How many photos', type: 'number', min: 4, max: 12 }],
    defaults: { eyebrow: 'Moments', title: 'Life at School', limit: 8 },
    style: { bg: 'soft' },
  },
  toppers: {
    label: 'Toppers & achievements', group: 'Home sections', dynamic: ['toppers'],
    fields: [...sectionHead, { name: 'limit', label: 'How many toppers', type: 'number', min: 3, max: 12 }],
    defaults: { eyebrow: 'Academic excellence', title: 'Our Star Performers', limit: 4 },
    style: { bg: 'navy' },
  },
  teachers: {
    label: 'Teacher highlights', group: 'Home sections', dynamic: ['teachers'],
    fields: [...sectionHead, { name: 'limit', label: 'How many teachers', type: 'number', min: 3, max: 12 }],
    defaults: { eyebrow: 'Our faculty', title: 'Meet Our Teachers', limit: 4 },
  },
  calendar: {
    label: 'Academic calendar (list + month panel)', group: 'Home sections', dynamic: ['calendar'],
    fields: [...sectionHead, { name: 'limit', label: 'How many upcoming entries to list', type: 'number', min: 3, max: 12 }],
    defaults: { eyebrow: 'Academic calendar', title: 'Coming Up at School', limit: 6 },
    style: { bg: 'soft' },
  },
  awards: {
    label: 'Awards & achievements', group: 'Home sections', dynamic: ['awards'],
    help: 'Awards are added under Awards & achievements in the admin panel (tick “Show on the homepage”).',
    fields: [...sectionHead, { name: 'showStats', label: 'Show the statistics band (counted automatically)', type: 'checkbox' },
      { name: 'limit', label: 'How many awards to show', type: 'number', min: 3, max: 12 }],
    defaults: { eyebrow: 'Pride of our school', title: 'Awards & Achievements', subtitle: '', showStats: true, limit: 6 },
    style: { bg: 'soft' },
  },
  facebook: {
    label: 'Facebook feed', group: 'Home sections', dynamic: [],
    help: 'Page ID and access token are configured securely under Settings → Facebook.',
    fields: [...sectionHead],
    defaults: { eyebrow: 'Social', title: 'Follow Us on Facebook', subtitle: '' },
  },
  admissionCta: {
    label: 'Admission call-to-action', group: 'Home sections',
    fields: [...sectionHead, { name: 'primaryText', label: 'Primary button', type: 'text', max: 40 }, { name: 'primaryLink', label: 'Primary link', type: 'url' },
      { name: 'secondaryText', label: 'Secondary button', type: 'text', max: 40 }, { name: 'secondaryLink', label: 'Secondary link', type: 'url' }],
    defaults: { eyebrow: 'Admissions open', title: 'Give your child the best start', subtitle: 'Send an admission enquiry in two minutes and our team will get back to you.', primaryText: 'Admission Enquiry', primaryLink: '/admission-enquiry', secondaryText: 'Admission Information', secondaryLink: '/admission-information' },
    style: { bg: 'gold', align: 'center' },
  },
  contactMap: {
    label: 'Contact details & map', group: 'Home sections',
    help: 'Address, phone, e-mail and map come from Settings → Contact information.',
    fields: [...sectionHead],
    defaults: { eyebrow: 'Get in touch', title: 'Visit or Contact Us', subtitle: '' },
  },

  heading: {
    label: 'Heading', group: 'Content blocks',
    fields: sectionHead,
    defaults: { eyebrow: '', title: 'Section heading', subtitle: '' },
    style: { paddingY: 'sm' },
  },
  richText: {
    label: 'Text', group: 'Content blocks',
    fields: [...sectionHead, { name: 'body', label: 'Text', type: 'richtext' }],
    defaults: { eyebrow: '', title: '', subtitle: '', body: '<p>Start writing…</p>' },
  },
  imageText: {
    label: 'Image + text', group: 'Content blocks',
    fields: [...sectionHead, { name: 'body', label: 'Text', type: 'richtext' }, { name: 'image', label: 'Image', type: 'image' }, { name: 'imageAlt', label: 'Image description (for accessibility)', type: 'text', max: 140 },
      { name: 'imageSide', label: 'Image position', type: 'select', options: [['right', 'Right'], ['left', 'Left']] }, ...buttonFields],
    defaults: { eyebrow: '', title: 'Title', subtitle: '', body: '<p>Describe this section.</p>', image: '', imageAlt: '', imageSide: 'right', buttonText: '', buttonLink: '' },
  },
  cards: {
    label: 'Cards / feature grid', group: 'Content blocks',
    fields: [...sectionHead, { name: 'columns', label: 'Columns', type: 'select', options: [['2', '2'], ['3', '3'], ['4', '4']] },
      { name: 'items', label: 'Cards', type: 'list', itemLabel: 'title', of: [
        { name: 'icon', label: 'Icon (emoji)', type: 'text', max: 4 }, { name: 'image', label: 'Image', type: 'image' },
        { name: 'title', label: 'Title', type: 'text', max: 100 }, { name: 'text', label: 'Text', type: 'textarea', rows: 3, max: 600 }, { name: 'link', label: 'Link (optional)', type: 'url' }] }],
    defaults: { eyebrow: '', title: 'Our strengths', subtitle: '', columns: '3', items: [{ icon: '📚', image: '', title: 'Card title', text: 'Short description.', link: '' }] },
  },
  banner: {
    label: 'Image banner', group: 'Content blocks',
    fields: [...sectionHead, { name: 'image', label: 'Background image', type: 'image' }, ...buttonFields,
      { name: 'height', label: 'Height', type: 'select', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] }],
    defaults: { eyebrow: '', title: 'Banner title', subtitle: '', image: '', buttonText: '', buttonLink: '', height: 'md' },
    style: { bg: 'navy', align: 'center', width: 'wide', paddingY: 'sm' },
  },
  imageGallery: {
    label: 'Image gallery', group: 'Content blocks',
    fields: [...sectionHead, { name: 'images', label: 'Images', type: 'images' }, { name: 'columns', label: 'Columns', type: 'select', options: [['2', '2'], ['3', '3'], ['4', '4']] }],
    defaults: { eyebrow: '', title: 'Photo gallery', subtitle: '', images: [], columns: '3' },
  },
  buttons: {
    label: 'Buttons', group: 'Content blocks',
    fields: [{ name: 'items', label: 'Buttons', type: 'list', itemLabel: 'text', of: [
      { name: 'text', label: 'Text', type: 'text', max: 50 }, { name: 'link', label: 'Link', type: 'url' },
      { name: 'variant', label: 'Style', type: 'select', options: [['primary', 'Blue'], ['gold', 'Green'], ['outline', 'Outline']] }] }],
    defaults: { items: [{ text: 'Contact Us', link: '/contact', variant: 'primary' }] },
    style: { paddingY: 'sm', align: 'center' },
  },
  video: {
    label: 'Video (YouTube / Vimeo)', group: 'Content blocks',
    fields: [...sectionHead, { name: 'url', label: 'Video link', type: 'url' }],
    defaults: { eyebrow: '', title: 'Watch', subtitle: '', url: '' },
  },
  container: {
    label: 'Container (rows & columns)', group: 'Layout',
    help: 'A flexible area: add rows, choose 1–4 columns, then put text, images, tables, alerts, cards or HTML into each column. Use the style settings for background, spacing and width.',
    fields: containerFields(sectionHead),
    get defaults() { return containerDefaults(); },
    style: { paddingY: 'md' },
  },
  spacer: {
    label: 'Spacer', group: 'Content blocks',
    fields: [{ name: 'size', label: 'Size', type: 'select', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] }],
    defaults: { size: 'md' },
    style: { paddingY: 'sm' },
  },
};

// Older pages stored this type (Notice board + Events). It now renders the same as `newsEvents` and is hidden from the Add menu.
SECTION_TYPES.noticesEvents = { ...SECTION_TYPES.newsEvents, label: 'News + Upcoming events (older version)', legacy: true };

export const SECTION_GROUPS = ['Layout', 'Home sections', 'Content blocks'];

export function newSection(type) {
  const def = SECTION_TYPES[type];
  if (!def) throw new Error('Unknown section type: ' + type);
  return {
    id: uid('sec'),
    type,
    visible: true,
    content: JSON.parse(JSON.stringify(def.defaults)),
    style: { ...DEFAULT_STYLE, ...(def.style || {}) },
  };
}

export function dynamicNeeds(sections = []) {
  const need = new Set();
  for (const s of sections) {
    for (const d of SECTION_TYPES[s.type]?.dynamic || []) need.add(d);
    if (s.type === 'container') { // home sections placed inside container columns
      for (const r of s.content?.rows || []) for (let i = 1; i <= 4; i++) for (const b of r?.[`col${i}`] || []) if (b?.kind === 'section') for (const d of SECTION_TYPES[b.sectionType]?.dynamic || []) need.add(d);
    }
  }
  return [...need];
}
