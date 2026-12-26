// Client-safe field definitions for the singleton settings documents.
// group → { label, doc: 'settings' | 'seo' | 'facebook', path: key inside the document, fields }

const linkList = (name, label) => ({
  name, label, type: 'list', itemLabel: 'label',
  of: [{ name: 'label', label: 'Label', type: 'text', required: true, max: 60 }, { name: 'href', label: 'Link', type: 'url', required: true }],
});

import { PRESETS, FONTS, RADII, HEADER_STYLES, HERO_STYLES, HERO_LOOKS, HERO_FRAMES } from './theme.js';

const opts = (o) => Object.entries(o).map(([v, x]) => [v, x.label]);

export const SETTINGS_GROUPS = {
  general: {
    label: 'Website settings', doc: 'settings', module: 'settings', workflow: false,
    help: 'School identity shown in the header, footer, browser tab and emails.',
    fields: [
      { name: 'schoolName', label: 'School name', type: 'text', required: true, max: 120 },
      { name: 'shortName', label: 'Short name / abbreviation', type: 'text', max: 20 },
      { name: 'tagline', label: 'Tagline / motto', type: 'text', max: 160 },
      { name: 'logo', label: 'Logo', type: 'image', noAdjust: true },
      { name: 'favicon', label: 'Favicon (square image)', type: 'image', noAdjust: true },
      { name: 'affiliation', label: 'Affiliation text', type: 'text', max: 160, help: 'e.g. Affiliated to CBSE, Affiliation No. 000000' },
      { name: 'established', label: 'Established (year)', type: 'text', max: 10 },
      { name: 'academicYear', label: 'Current academic year', type: 'text', max: 20, help: 'e.g. 2026-27. The public site shows only this session\'s calendar, events, notices, news, gallery and toppers.' },
      { name: 'sessionStartMonth', label: 'Session starts in', type: 'select', options: [['1', 'January'], ['2', 'February'], ['3', 'March'], ['4', 'April'], ['5', 'May'], ['6', 'June'], ['7', 'July'], ['8', 'August'], ['9', 'September'], ['10', 'October'], ['11', 'November'], ['12', 'December']] },
      { name: 'sessionFilter', label: 'Show only the current session on the public website', type: 'checkbox', help: 'Older records stay in the admin panel. Remove them under Data clean-up.' },
      { name: 'alumniRoles', label: 'Alumni association roles (one per line, highest rank first)', type: 'textarea', rows: 6, max: 1200, help: 'Shown as a dropdown on each alumnus and as a badge on the photo. Renaming a role here does not change alumni already saved with the old name.' },
      { name: 'admissionOpen', label: 'Admissions are open (shows banner in header)', type: 'checkbox' },
      { name: 'admissionNotice', label: 'Admission banner text', type: 'text', max: 160 },
      { name: 'cookieEnabled', label: 'Show cookie / privacy notice', type: 'checkbox' },
      { name: 'cookieText', label: 'Cookie notice text', type: 'textarea', rows: 2, max: 400 },
      { name: 'whatsappEnabled', label: 'Show floating WhatsApp button', type: 'checkbox' },
    ],
  },
  theme: {
    label: 'Theme & appearance', doc: 'settings', module: 'settings',
    help: 'Choose the colour scheme, fonts and corner style for the whole website. Changes go live as soon as you save.',
    fields: [
      { name: 'preset', label: 'Colour scheme', type: 'select', options: [...opts(PRESETS), ['custom', 'Custom colours']] },
      { name: 'primary', label: 'Primary colour (header, buttons, headings)', type: 'color' },
      { name: 'accent', label: 'Accent colour (highlights, badges, links)', type: 'color' },
      { name: 'headingFont', label: 'Heading font', type: 'select', options: opts(FONTS) },
      { name: 'bodyFont', label: 'Body font', type: 'select', options: opts(FONTS) },
      { name: 'radius', label: 'Corner style', type: 'select', options: opts(RADII) },
      { name: 'heroStyle', label: 'Homepage hero banner design', type: 'select', options: opts(HERO_STYLES) },
      { name: 'heroLook', label: 'Hero banner look', type: 'select', options: opts(HERO_LOOKS) },
      { name: 'heroFrame', label: 'Hero banner frame height', type: 'select', options: opts(HERO_FRAMES) },
      { name: 'headerStyle', label: 'Header menu design', type: 'select', options: opts(HEADER_STYLES) },
      { name: 'headerSticky', label: 'Keep the menu visible while scrolling', type: 'checkbox' },
      { name: 'headerTopBar', label: 'Show the top contact bar (phone, e-mail, social icons)', type: 'checkbox' },
      { name: 'headerSearch', label: 'Show the search button', type: 'checkbox' },
      { name: 'headerCta', label: 'Show the call-to-action button', type: 'checkbox' },
      { name: 'headerCtaText', label: 'Button text', type: 'text', max: 30 },
      { name: 'headerCtaLink', label: 'Button link', type: 'url' },
    ],
  },
  contact: {
    label: 'Contact information', doc: 'settings', module: 'settings',
    help: 'Used in the top header, footer, contact page and the homepage map.',
    fields: [
      { name: 'address', label: 'Address', type: 'textarea', rows: 3, max: 400 },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Primary phone', type: 'tel' },
      { name: 'phone2', label: 'Secondary phone', type: 'tel' },
      { name: 'whatsapp', label: 'WhatsApp number (with country code, digits only)', type: 'text', max: 20, help: 'e.g. 919876543210' },
      { name: 'officeHours', label: 'Office hours', type: 'text', max: 160 },
      { name: 'mapEmbed', label: 'Google Maps embed URL', type: 'url', help: 'Google Maps → Share → Embed a map → copy the src="…" link' },
      { name: 'mapLink', label: 'Google Maps directions link', type: 'url' },
    ],
  },
  social: {
    label: 'Social media', doc: 'settings', module: 'settings',
    fields: [
      { name: 'facebook', label: 'Facebook page URL', type: 'url' },
      { name: 'instagram', label: 'Instagram URL', type: 'url' },
      { name: 'youtube', label: 'YouTube URL', type: 'url' },
      { name: 'twitter', label: 'X / Twitter URL', type: 'url' },
      { name: 'linkedin', label: 'LinkedIn URL', type: 'url' },
    ],
  },
  nav: {
    label: 'Navigation menu', doc: 'settings', module: 'settings',
    help: 'The main menu. Add a sub-menu by adding items under “Dropdown items”.',
    fields: [{
      name: 'items', label: 'Menu items', type: 'list', itemLabel: 'label',
      of: [{ name: 'label', label: 'Label', type: 'text', required: true, max: 40 }, { name: 'href', label: 'Link (leave empty for a dropdown-only item)', type: 'url' }, linkList('children', 'Dropdown items')],
    }],
  },
  footer: {
    label: 'Footer', doc: 'settings', module: 'settings',
    fields: [
      { name: 'about', label: 'About text', type: 'textarea', rows: 3, max: 500 },
      { name: 'columns', label: 'Link columns', type: 'list', itemLabel: 'title', of: [{ name: 'title', label: 'Column title', type: 'text', required: true, max: 40 }, linkList('links', 'Links')] },
      { name: 'copyright', label: 'Copyright line', type: 'text', max: 200 },
    ],
  },
  seo: {
    label: 'SEO', doc: 'seo', module: 'settings',
    help: 'Defaults used when a page has no SEO title/description of its own. Each page can override these from the front-end editor.',
    fields: [
      { name: 'titleTemplate', label: 'Title template', type: 'text', max: 120, help: 'Use %s for the page title, e.g. “%s | Greenfield Public School”' },
      { name: 'defaultTitle', label: 'Homepage title', type: 'text', max: 120 },
      { name: 'defaultDescription', label: 'Default description (max 160 characters)', type: 'textarea', rows: 2, max: 200 },
      { name: 'keywords', label: 'Keywords (comma separated)', type: 'text', max: 300 },
      { name: 'ogImage', label: 'Default social-share image', type: 'image', noAdjust: true },
      { name: 'googleVerification', label: 'Google Search Console verification code', type: 'text', max: 120 },
      { name: 'robotsIndex', label: 'Allow search engines to index the site', type: 'checkbox' },
      {
        name: 'overrides', label: 'Per-URL overrides', type: 'list', itemLabel: 'path',
        of: [{ name: 'path', label: 'Path (e.g. /notices)', type: 'text', required: true, max: 200 }, { name: 'title', label: 'SEO title', type: 'text', max: 120 }, { name: 'description', label: 'SEO description', type: 'textarea', rows: 2, max: 200 }, { name: 'ogImage', label: 'Share image', type: 'image', noAdjust: true }],
      },
    ],
  },
  facebook: {
    label: 'Facebook integration', doc: 'facebook', module: 'settings',
    help: 'Posts are fetched on the server with the official Graph API. The access token is stored encrypted and is never sent to the browser. If it is empty or expires, visitors see the official Facebook page plugin instead.',
    fields: [
      { name: 'enabled', label: 'Show Facebook feed on the website', type: 'checkbox' },
      { name: 'pageId', label: 'Facebook Page ID', type: 'text', max: 60 },
      { name: 'pageUrl', label: 'Facebook Page URL', type: 'url' },
      { name: 'postLimit', label: 'Number of posts to show', type: 'number', min: 1, max: 12 },
      { name: 'accessToken', label: 'Page access token', type: 'secret', help: 'Leave blank to keep the current token. Paste a new long-lived Page access token to replace it.' },
    ],
  },
};
