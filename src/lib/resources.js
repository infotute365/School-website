// Client-safe description of every managed content type. The same config drives:
//   • the admin list / form screens        • the front-end "edit this" side panel
//   • server-side validation / sanitising  • the approval-workflow diff view
// Select options are [value, label] pairs.

export const NOTICE_CATEGORIES = ['General', 'Circular', 'Academic', 'Examination', 'Admission', 'Holiday', 'Fee', 'Event', 'Transport'].map((x) => [x, x]);
export const EVENT_CATEGORIES = ['Annual Function', 'Sports Day', 'Cultural Activities', 'Independence Day', 'Republic Day', 'Educational Tours', 'Competitions', 'Parent Meet', 'Other Activities'].map((x) => [x, x]);
export const GALLERY_CATEGORIES = ['Annual Function', 'Sports Day', 'Cultural Activities', 'Independence Day', 'Republic Day', 'Educational Tours', 'School Infrastructure', 'Other Activities'].map((x) => [x, x]);
export const DOCUMENT_CATEGORIES = ['School Recognition Certificate', 'Affiliation Certificate', 'NOC', 'Building Safety Certificate', 'Fire Safety Certificate', 'Health and Sanitation Certificate', 'Water Testing Report', 'Land Certificate', 'School Infrastructure Details', 'Fee Structure', 'Academic Calendar', 'School Management Committee Details', 'Teacher Details', 'Other Mandatory Disclosures'].map((x) => [x, x]);
export const AWARD_CATEGORIES = [['academic', 'Academic'], ['sports', 'Sports'], ['arts', 'Arts & Culture'], ['school', 'School recognition'], ['teacher', 'Teacher / Staff'], ['other', 'Other']];
export const AWARD_LEVELS = [['school', 'School'], ['district', 'District'], ['state', 'State'], ['national', 'National'], ['international', 'International']];
export const AWARD_RANKS = [['gold', 'Gold / First'], ['silver', 'Silver / Second'], ['bronze', 'Bronze / Third'], ['winner', 'Winner'], ['runnerup', 'Runner-up'], ['certificate', 'Certificate / Recognition']];
export const COUNCIL_CATEGORIES = [['seniors', 'Seniors (IX–XII)'], ['middle', 'Middle (VI–VIII)'], ['juniors', 'Juniors (III–V)'], ['school', 'Whole school']];
export const COUNCIL_POSTS = ['Head Boy', 'Head Girl', 'Vice Head Boy', 'Vice Head Girl', 'Cultural Secretary', 'Co-Cultural Secretary', 'Games Captain', 'Co-Games Captain', 'Discipline Captain', 'Literary Secretary', 'House Captain'];
export const CALENDAR_TYPES = [['holiday', 'Holiday'], ['exam', 'Examination'], ['ptm', 'Parent-Teacher Meeting'], ['activity', 'School activity'], ['other', 'Other']];
export const CLASS_OPTIONS = ['Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => 'Class ' + (i + 1))].map((x) => [x, x]);
export const ENQUIRY_STATUSES = [['new', 'New'], ['contacted', 'Contacted'], ['under_process', 'Under Process'], ['converted', 'Converted'], ['rejected', 'Rejected']];
export const GENDERS = [['Male', 'Male'], ['Female', 'Female'], ['Other', 'Other']];

export const TENDER_CATEGORIES = ['Works', 'Supplies', 'Services', 'Other'];
import { VACANCY_DEPARTMENTS, VACANCY_TYPES } from './careers.js';
const published = { name: 'published', label: 'Published (visible on website)', type: 'checkbox' };
const order = { name: 'order', label: 'Display order', type: 'number', help: 'Lower numbers appear first. You can also drag rows in the list.' };

// The tender result is recorded on its own screen (admin → Tenders → Record result), not on the create/edit form.
export const TENDER_RESULT_FIELDS = [
  { name: 'outcome', label: 'Result', type: 'select', options: [['', 'Not decided yet'], ['awarded', 'Awarded'], ['cancelled', 'Cancelled']] },
  { name: 'awardee', label: 'Awarded to', type: 'text', max: 160, showIf: { outcome: 'awarded' } },
  { name: 'awardAmount', label: 'Awarded amount', type: 'text', max: 60, showIf: { outcome: 'awarded' } },
  { name: 'awardDate', label: 'Award date', type: 'date', showIf: { outcome: 'awarded' } },
  { name: 'awardNotice', label: 'Award notice (PDF, Word or Excel, optional)', type: 'file', accept: 'doc', showIf: { outcome: 'awarded' } },
  { name: 'cancelReason', label: 'Reason for cancelling', type: 'textarea', rows: 2, max: 400, showIf: { outcome: 'cancelled' } },
];

export const RESOURCES = {
  banners: {
    key: 'banners', label: 'Banner', plural: 'Banners', module: 'banners', workflow: true, versioned: true, orderable: true,
    titleField: 'title', sort: { order: 1, createdAt: -1 },
    columns: [{ key: 'image', type: 'image' }, { key: 'title' }, { key: 'active', type: 'bool', label: 'Active' }],
    search: ['title', 'subtitle'],
    defaults: { placement: 'home', active: true, order: 0 },
    fields: [
      { name: 'image', label: 'Banner image (recommended 1920×800)', type: 'image', noFrame: true, minWidth: 1400, required: true },
      { name: 'title', label: 'Headline', type: 'text', max: 120 },
      { name: 'subtitle', label: 'Sub-headline', type: 'textarea', rows: 2, max: 300 },
      { name: 'buttonText', label: 'Button text', type: 'text', max: 40 },
      { name: 'buttonLink', label: 'Button link', type: 'url' },
      { name: 'tag', label: 'Tag above the headline (designs A–C), e.g. “100+ years legacy”', type: 'text', max: 60 },
      { name: 'body', label: 'Short paragraph or quote (designs A–C)', type: 'textarea', rows: 3, max: 300 },
      { name: 'button2Text', label: 'Second button text (designs A–C)', type: 'text', max: 40 },
      { name: 'button2Link', label: 'Second button link', type: 'url' },
      { name: 'active', label: 'Show this banner', type: 'checkbox' },
      order,
    ],
  },
  notices: {
    key: 'notices', label: 'Notice', plural: 'Notices', module: 'notices', workflow: true, versioned: true, slugFrom: 'title',
    titleField: 'title', sort: { pinned: -1, publishDate: -1 }, publicPath: '/notices/{slug}',
    columns: [{ key: 'title' }, { key: 'category' }, { key: 'publishDate', type: 'date', label: 'Published' }, { key: 'expiryDate', type: 'date', label: 'Expires' }, { key: 'status', type: 'status', label: 'Status' }, { key: 'important', type: 'bool', label: 'Important' }, { key: 'pinned', type: 'bool', label: 'Pinned' }],
    search: ['title', 'category', 'description'],
    filters: [{ name: 'category', options: NOTICE_CATEGORIES }],
    defaults: { category: 'General', important: false, pinned: false, published: true },
    fields: [
      { name: 'title', label: 'Notice title', type: 'text', required: true, max: 200 },
      { name: 'category', label: 'Category', type: 'select', options: NOTICE_CATEGORIES, required: true },
      { name: 'description', label: 'Notice description', type: 'richtext' },
      { name: 'publishDate', label: 'Publishing date', type: 'date', required: true },
      { name: 'expiryDate', label: 'Expiry date (optional — after this the notice shows as Expired)', type: 'date' },
      { name: 'attachment', label: 'PDF attachment (optional)', type: 'file', accept: 'pdf' },
      { name: 'important', label: 'Highlight as important', type: 'checkbox' },
      { name: 'pinned', label: 'Pin to top', type: 'checkbox' },
      published,
    ],
  },
  tenders: {
    key: 'tenders', label: 'Tender', plural: 'Tenders', module: 'tenders', workflow: true, versioned: true, slugFrom: 'title',
    titleField: 'title', sort: { publishDate: -1 }, publicPath: '/tenders/{slug}',
    columns: [{ key: 'tenderNo', label: 'Tender no.' }, { key: 'title' }, { key: 'category' }, { key: 'closingDate', type: 'date', label: 'Closing' }, { key: 'state', type: 'tender', label: 'Status' }, { key: 'awardee', type: 'tenderResult', label: 'Result' }],
    search: ['title', 'tenderNo', 'category', 'description'],
    filters: [{ name: 'category', options: TENDER_CATEGORIES }],
    defaults: { category: 'Supplies', outcome: '', published: true, documents: [], corrigenda: [] },
    fields: [
      { name: 'tenderNo', label: 'Tender / NIT number', type: 'text', max: 60, placeholder: 'GPS/T/2026/07' },
      { name: 'title', label: 'Tender title', type: 'text', required: true, max: 200 },
      { name: 'category', label: 'Category', type: 'select', options: TENDER_CATEGORIES, required: true },
      { name: 'description', label: 'Description, eligibility and how to submit', type: 'richtext' },
      { name: 'publishDate', label: 'Published on', type: 'date', required: true },
      { name: 'queryDate', label: 'Last date for pre-bid queries (optional)', type: 'datetime' },
      { name: 'closingDate', label: 'Closing date and time', type: 'datetime', required: true },
      { name: 'openingDate', label: 'Opening date and time (optional)', type: 'datetime' },
      { name: 'estimatedValue', label: 'Estimated value (optional)', type: 'text', max: 60, placeholder: '₹ 4,50,000' },
      { name: 'emd', label: 'EMD / earnest money (optional)', type: 'text', max: 60 },
      { name: 'fee', label: 'Tender fee (optional)', type: 'text', max: 60 },
      { name: 'contact', label: 'Contact person for this tender (optional)', type: 'textarea', rows: 2, max: 300 },
      { name: 'documents', label: 'Tender documents (NIT, BOQ, terms…)', type: 'list', itemLabel: 'title', of: [
        { name: 'title', label: 'Document name', type: 'text', required: true, max: 120 },
        { name: 'file', label: 'File (PDF, Word or Excel)', type: 'file', accept: 'doc', required: true },
      ] },
      { name: 'corrigenda', label: 'Corrigenda / amendments (newest last)', type: 'list', itemLabel: 'text', of: [
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'text', label: 'What changed', type: 'textarea', rows: 2, required: true, max: 600 },
        { name: 'file', label: 'Corrigendum file (optional)', type: 'file', accept: 'doc' },
      ] },
      ...TENDER_RESULT_FIELDS.map((f) => ({ ...f, hidden: true })), // recorded on their own screen (Record result)
      published,
    ],
  },
  vacancies: {
    key: 'vacancies', label: 'Vacancy', plural: 'Vacancies', module: 'careers', workflow: true, versioned: true, slugFrom: 'title',
    titleField: 'title', sort: { publishDate: -1 }, publicPath: '/careers/{slug}',
    columns: [{ key: 'title' }, { key: 'department' }, { key: 'jobType', label: 'Type' }, { key: 'closingDate', type: 'date', label: 'Last date' }, { key: 'state', type: 'vacancy', label: 'Status' }, { key: 'apps', type: 'apps', label: 'Applications' }],
    search: ['title', 'department', 'description', 'qualification'],
    filters: [{ name: 'department', options: VACANCY_DEPARTMENTS }],
    defaults: { department: 'Teaching', jobType: 'Full time', posts: 1, published: true },
    fields: [
      { name: 'title', label: 'Post / position', type: 'text', required: true, max: 160, placeholder: 'PGT Mathematics' },
      { name: 'department', label: 'Department', type: 'select', options: VACANCY_DEPARTMENTS, required: true },
      { name: 'jobType', label: 'Type of job', type: 'select', options: VACANCY_TYPES, required: true },
      { name: 'posts', label: 'Number of posts', type: 'number', min: 1, max: 100 },
      { name: 'qualification', label: 'Qualification', type: 'textarea', rows: 2, max: 400 },
      { name: 'experience', label: 'Experience (optional)', type: 'text', max: 160, placeholder: '3+ years' },
      { name: 'pay', label: 'Pay / salary (optional)', type: 'text', max: 120 },
      { name: 'description', label: 'Job description, eligibility and how to apply', type: 'richtext' },
      { name: 'publishDate', label: 'Published on', type: 'date', required: true },
      { name: 'closingDate', label: 'Last date and time to apply', type: 'datetime', required: true },
      { name: 'attachment', label: 'Full notification (PDF, Word, optional)', type: 'file', accept: 'doc' },
      published,
    ],
  },
  albums: {
    key: 'albums', label: 'Gallery album', plural: 'Gallery albums', module: 'gallery', workflow: true, versioned: true, slugFrom: 'title', orderable: false,
    titleField: 'title', sort: { eventDate: -1, createdAt: -1 }, publicPath: '/gallery/{slug}',
    columns: [{ key: 'cover', type: 'image' }, { key: 'title' }, { key: 'category' }, { key: 'eventDate', type: 'date', label: 'Date' }, { key: 'published', type: 'bool', label: 'Published' }],
    search: ['title', 'category', 'description'],
    filters: [{ name: 'category', options: GALLERY_CATEGORIES }],
    defaults: { category: 'Other Activities', published: true, featured: false },
    fields: [
      { name: 'title', label: 'Album title', type: 'text', required: true, max: 160 },
      { name: 'category', label: 'Category', type: 'select', options: GALLERY_CATEGORIES, required: true },
      { name: 'description', label: 'Description', type: 'textarea', rows: 3, max: 800 },
      { name: 'eventDate', label: 'Event date', type: 'date' },
      { name: 'cover', label: 'Cover image (auto-set from first photo if empty)', type: 'image' },
      { name: 'featured', label: 'Show photos on the homepage gallery', type: 'checkbox' },
      published,
    ],
  },
  teachers: {
    key: 'teachers', label: 'Teacher', plural: 'Teachers', module: 'teachers', workflow: true, versioned: true, slugFrom: 'name', orderable: true,
    titleField: 'name', sort: { order: 1, name: 1 }, publicPath: '/teachers/{slug}',
    columns: [{ key: 'photo', type: 'image' }, { key: 'name' }, { key: 'designation' }, { key: 'subject' }, { key: 'featured', type: 'bool', label: 'Highlight' }],
    search: ['name', 'subject', 'department', 'designation'],
    defaults: { published: true, featured: false, showContact: false, order: 0 },
    fields: [
      { name: 'photo', label: 'Profile photograph', type: 'image' },
      { name: 'name', label: 'Teacher name', type: 'text', required: true, max: 120 },
      { name: 'designation', label: 'Designation', type: 'text', max: 120 },
      { name: 'subject', label: 'Subject', type: 'text', max: 100 },
      { name: 'department', label: 'Department', type: 'text', max: 100 },
      { name: 'qualification', label: 'Qualification', type: 'text', max: 200 },
      { name: 'experience', label: 'Experience', type: 'text', max: 60, help: 'e.g. 12 years' },
      { name: 'bio', label: 'Short biography', type: 'richtext' },
      { name: 'email', label: 'Email (optional)', type: 'email' },
      { name: 'phone', label: 'Phone (optional)', type: 'tel' },
      { name: 'showContact', label: 'Show contact details publicly', type: 'checkbox' },
      { name: 'featured', label: 'Highlight on homepage', type: 'checkbox' },
      order, published,
    ],
  },
  staff: {
    key: 'staff', label: 'Staff member', plural: 'Staff', module: 'staff', workflow: true, versioned: true, orderable: true,
    titleField: 'name', sort: { order: 1, name: 1 },
    columns: [{ key: 'photo', type: 'image' }, { key: 'name' }, { key: 'designation' }, { key: 'department' }],
    search: ['name', 'designation', 'department'],
    defaults: { published: true, order: 0 },
    fields: [
      { name: 'photo', label: 'Photograph', type: 'image' },
      { name: 'name', label: 'Name', type: 'text', required: true, max: 120 },
      { name: 'designation', label: 'Designation', type: 'text', max: 120 },
      { name: 'department', label: 'Department', type: 'text', max: 100 },
      { name: 'description', label: 'Brief description', type: 'textarea', rows: 3, max: 600 },
      order, published,
    ],
  },
  leaders: {
    key: 'leaders', label: 'Leader message', plural: 'Leadership messages', module: 'messages', workflow: true, versioned: true, slugFrom: 'name', orderable: true,
    titleField: 'name', sort: { order: 1, createdAt: 1 }, publicPath: '/leadership/{slug}',
    columns: [{ key: 'photo', type: 'image' }, { key: 'name' }, { key: 'designation' }, { key: 'showOnHome', type: 'bool', label: 'On homepage' }, { key: 'published', type: 'bool', label: 'Published' }],
    search: ['name', 'designation'],
    defaults: { published: true, showOnHome: true, order: 0 },
    fields: [
      { name: 'photo', label: 'Profile photograph (portrait or square works best)', type: 'image' },
      { name: 'name', label: 'Name', type: 'text', required: true, max: 120 },
      { name: 'designation', label: 'Designation (e.g. Chairman, Principal, Vice Principal)', type: 'text', required: true, max: 120 },
      { name: 'qualification', label: 'Qualification (optional)', type: 'text', max: 200 },
      { name: 'quote', label: 'Highlighted quote shown above the message (optional)', type: 'textarea', rows: 2, max: 400 },
      { name: 'message', label: 'Message', type: 'richtext', required: true },
      { name: 'showOnHome', label: 'Show on the homepage', type: 'checkbox' },
      order, published,
    ],
  },
  documents: {
    key: 'documents', label: 'Document', plural: 'Mandatory documents', module: 'documents', workflow: true, versioned: true, orderable: true,
    titleField: 'title', sort: { category: 1, order: 1, publishDate: -1 },
    columns: [{ key: 'category' }, { key: 'title' }, { key: 'publishDate', type: 'date', label: 'Published' }, { key: 'docStatus', label: 'Status' }],
    search: ['title', 'category', 'description'],
    filters: [{ name: 'category', options: DOCUMENT_CATEGORIES }],
    defaults: { docStatus: 'available', published: true, order: 0 },
    fields: [
      { name: 'category', label: 'Document category', type: 'select', options: DOCUMENT_CATEGORIES, required: true },
      { name: 'title', label: 'Document title', type: 'text', required: true, max: 200 },
      { name: 'description', label: 'Description', type: 'textarea', rows: 3, max: 800 },
      { name: 'file', label: 'PDF file (upload or replace)', type: 'file', accept: 'pdf' },
      { name: 'publishDate', label: 'Publishing date', type: 'date' },
      { name: 'docStatus', label: 'Document status', type: 'select', options: [['available', 'Available'], ['updating', 'Being updated'], ['not_applicable', 'Not applicable']] },
      order, published,
    ],
  },
  toppers: {
    key: 'toppers', label: 'Topper', plural: 'Toppers', module: 'toppers', workflow: true, versioned: true,
    titleField: 'name', sort: { academicYear: -1, className: 1, rank: 1 },
    columns: [{ key: 'photo', type: 'image' }, { key: 'name' }, { key: 'className', label: 'Class' }, { key: 'academicYear', label: 'Year' }, { key: 'percentage', label: '%' }, { key: 'rank' }],
    search: ['name', 'className', 'academicYear', 'exam'],
    filters: [{ name: 'academicYear', dynamic: true }],
    defaults: { published: true, featured: false, rank: 1 },
    fields: [
      { name: 'photo', label: 'Student photograph', type: 'image' },
      { name: 'name', label: 'Student name', type: 'text', required: true, max: 120 },
      { name: 'academicYear', label: 'Academic year', type: 'text', required: true, max: 20, help: 'e.g. 2025-26' },
      { name: 'className', label: 'Class / Standard', type: 'text', required: true, max: 40 },
      { name: 'exam', label: 'Examination', type: 'text', max: 100 },
      { name: 'percentage', label: 'Percentage / marks', type: 'text', max: 40, help: 'e.g. 98.4% or 492/500' },
      { name: 'rank', label: 'Rank / position', type: 'number', min: 1, max: 999 },
      { name: 'description', label: 'Achievement description', type: 'textarea', rows: 3, max: 600 },
      { name: 'featured', label: 'Feature on homepage', type: 'checkbox' },
      published,
    ],
  },
  alumni: {
    key: 'alumni', label: 'Alumnus', plural: 'Alumni', module: 'alumni', workflow: true, versioned: true, slugFrom: 'name',
    titleField: 'name', sort: { published: 1, batch: -1, order: 1, name: 1 }, publicPath: '/alumni',
    columns: [{ key: 'photo', type: 'image' }, { key: 'name' }, { key: 'batch' }, { key: 'role', label: 'Role' }, { key: 'term', label: 'Term' }, { key: 'profession' }, { key: 'source' }],
    search: ['name', 'profession', 'organisation', 'city'],
    filters: [{ name: 'source', options: [['form', 'Submitted on the website (check these)'], ['admin', 'Added by admin']] }],
    defaults: { batch: new Date().getFullYear() - 5, source: 'admin', published: true },
    fields: [
      { name: 'name', label: 'Full name', type: 'text', required: true, max: 120 },
      { name: 'batch', label: 'Batch (year of passing Class XII / X)', type: 'number', required: true, min: 1950, max: 2100 },
      { name: 'role', label: 'Role in the Alumni Association (shown as a badge on the photo)', type: 'rolepick', max: 40 },
      { name: 'term', label: 'Term (optional), e.g. 2026–28', type: 'text', max: 20 },
      { name: 'photo', label: 'Photo', type: 'image' },
      { name: 'profession', label: 'Profession / designation', type: 'text', max: 120 },
      { name: 'organisation', label: 'Organisation / institution', type: 'text', max: 150 },
      { name: 'city', label: 'City / country', type: 'text', max: 100 },
      { name: 'bio', label: 'Short note or quote (shown on the card)', type: 'textarea', rows: 3, max: 400 },
      { name: 'story', label: 'Longer story for the profile page (optional)', type: 'richtext' },
      { name: 'achievements', label: 'Achievements for the profile page (one per line)', type: 'textarea', rows: 4, max: 1500 },
      { name: 'linkedin', label: 'LinkedIn page', type: 'url', webOnly: true },
      { name: 'facebook', label: 'Facebook page', type: 'url', webOnly: true },
      { name: 'instagram', label: 'Instagram page', type: 'url', webOnly: true },
      { name: 'youtube', label: 'YouTube channel', type: 'url', webOnly: true },
      { name: 'twitter', label: 'X / Twitter page', type: 'url', webOnly: true },
      { name: 'website', label: 'Website / portfolio', type: 'url', webOnly: true },
      { name: 'featured', label: 'Feature at the top of the Alumni page', type: 'checkbox' },
      { name: 'email', label: 'Contact email (private – never shown)', type: 'email' },
      { name: 'phone', label: 'Contact phone (private – never shown)', type: 'tel' },
      { name: 'message', label: 'Message from the website form (private)', type: 'textarea', rows: 3, max: 1000 },
      order,
      { name: 'published', label: 'Approved – show on the website', type: 'checkbox', help: 'Entries sent from the website form stay hidden until you tick this.' },
    ],
  },
  council: {
    key: 'council', label: 'Council member', plural: 'Student council', module: 'council', workflow: true, versioned: true,
    titleField: 'name', sort: { session: -1, category: 1, order: 1, createdAt: 1 }, publicPath: '/student-council',
    columns: [{ key: 'photo', type: 'image' }, { key: 'post' }, { key: 'name' }, { key: 'className' }, { key: 'session' }],
    search: ['name', 'post', 'session'],
    filters: [{ name: 'category', options: COUNCIL_CATEGORIES }],
    defaults: { category: 'seniors', featured: false, published: true },
    fields: [
      { name: 'session', label: 'Academic session', type: 'text', required: true, max: 20, placeholder: '2026-27', help: 'Use the same format as the academic year in Settings so it shows as the current council.' },
      { name: 'category', label: 'Category', type: 'select', options: COUNCIL_CATEGORIES, required: true },
      { name: 'post', label: 'Post', type: 'text', required: true, max: 80, placeholder: 'Head Boy', help: 'Suggestions: ' + COUNCIL_POSTS.join(', ') },
      { name: 'name', label: 'Student name', type: 'text', required: true, max: 120 },
      { name: 'className', label: 'Class & section', type: 'text', max: 20, placeholder: 'XII C' },
      { name: 'photo', label: 'Photo', type: 'image' },
      { name: 'featured', label: 'Show as a large feature card (e.g. Head Boy / Head Girl)', type: 'checkbox' },
      order,
      published,
    ],
  },
  awards: {
    key: 'awards', label: 'Award', plural: 'Awards & achievements', module: 'awards', workflow: true, versioned: true, slugFrom: 'title',
    titleField: 'title', sort: { year: -1, order: 1, createdAt: -1 }, publicPath: '/achievements/{slug}',
    columns: [{ key: 'photo', type: 'image' }, { key: 'title' }, { key: 'category' }, { key: 'level' }, { key: 'year' }],
    search: ['title', 'awardee', 'awardedBy', 'className'],
    filters: [{ name: 'category', options: AWARD_CATEGORIES }, { name: 'level', options: AWARD_LEVELS }],
    defaults: { category: 'academic', level: 'school', year: new Date().getFullYear(), showOnHome: true, published: true },
    fields: [
      { name: 'title', label: 'Award / achievement title', type: 'text', required: true, max: 200 },
      { name: 'category', label: 'Category', type: 'select', options: AWARD_CATEGORIES, required: true },
      { name: 'level', label: 'Level', type: 'select', options: AWARD_LEVELS, required: true },
      { name: 'rank', label: 'Medal / position', type: 'select', options: AWARD_RANKS },
      { name: 'year', label: 'Year', type: 'number', required: true, min: 1950, max: 2100 },
      { name: 'date', label: 'Date (optional)', type: 'date' },
      { name: 'awardee', label: 'Awarded to (student / teacher / team)', type: 'text', max: 200 },
      { name: 'className', label: 'Class (for students)', type: 'text', max: 40 },
      { name: 'awardedBy', label: 'Awarded by (organisation)', type: 'text', max: 200 },
      { name: 'photo', label: 'Main photo', type: 'image' },
      { name: 'photos', label: 'More photographs', type: 'images' },
      { name: 'description', label: 'Details', type: 'richtext' },
      { name: 'featured', label: 'Feature on the Achievements page (large banner)', type: 'checkbox' },
      { name: 'showOnHome', label: 'Show on the homepage', type: 'checkbox' },
      order,
      published,
    ],
  },
  events: {
    key: 'events', label: 'Event', plural: 'Events', module: 'events', workflow: true, versioned: true, slugFrom: 'title',
    titleField: 'title', sort: { date: -1 }, publicPath: '/events/{slug}',
    columns: [{ key: 'banner', type: 'image' }, { key: 'title' }, { key: 'category' }, { key: 'date', type: 'date', label: 'Date' }, { key: 'location' }],
    search: ['title', 'category', 'location'],
    filters: [{ name: 'category', options: EVENT_CATEGORIES }],
    defaults: { category: 'Other Activities', published: true },
    fields: [
      { name: 'title', label: 'Event title', type: 'text', required: true, max: 200 },
      { name: 'category', label: 'Event category', type: 'select', options: EVENT_CATEGORIES, required: true },
      { name: 'date', label: 'Event date', type: 'date', required: true },
      { name: 'endDate', label: 'End date (if multi-day)', type: 'date' },
      { name: 'time', label: 'Time', type: 'text', max: 60, help: 'e.g. 9:30 AM onwards' },
      { name: 'location', label: 'Location', type: 'text', max: 200 },
      { name: 'banner', label: 'Event banner', type: 'image' },
      { name: 'description', label: 'Event description', type: 'richtext' },
      { name: 'photos', label: 'Event photographs', type: 'images' },
      published,
    ],
  },
  news: {
    key: 'news', label: 'News story', plural: 'News & activities', module: 'news', workflow: true, versioned: true, slugFrom: 'title',
    titleField: 'title', sort: { date: -1 }, publicPath: '/news/{slug}',
    columns: [{ key: 'image', type: 'image' }, { key: 'title' }, { key: 'date', type: 'date', label: 'Date' }],
    search: ['title', 'summary'],
    defaults: { published: true },
    fields: [
      { name: 'title', label: 'Headline', type: 'text', required: true, max: 200 },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'image', label: 'Image', type: 'image' },
      { name: 'summary', label: 'Short summary', type: 'textarea', rows: 2, max: 300 },
      { name: 'content', label: 'Full story', type: 'richtext' },
      published,
    ],
  },
  calendar: {
    key: 'calendar', label: 'Calendar entry', plural: 'Academic calendar', module: 'calendar', workflow: true, versioned: true,
    titleField: 'title', sort: { startDate: 1 },
    columns: [{ key: 'title' }, { key: 'type' }, { key: 'startDate', type: 'date', label: 'From' }, { key: 'endDate', type: 'date', label: 'To' }],
    search: ['title', 'description'],
    filters: [{ name: 'type', options: CALENDAR_TYPES }],
    defaults: { type: 'activity', published: true },
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 200 },
      { name: 'type', label: 'Type', type: 'select', options: CALENDAR_TYPES, required: true },
      { name: 'startDate', label: 'Start date', type: 'date', required: true },
      { name: 'endDate', label: 'End date (leave empty for a single day)', type: 'date' },
      { name: 'description', label: 'Details', type: 'textarea', rows: 3, max: 600 },
      published,
    ],
  },
};

// Resources with bespoke admin screens (still listed here for labels / permissions / revisions).
export const SPECIAL = {
  pages: { key: 'pages', label: 'Page', plural: 'Pages', module: 'pages', titleField: 'title' },
  tender_queries: { key: 'tender_queries', label: 'Tender query', plural: 'Tender queries', module: 'tender_queries', titleField: 'name' },
  enquiries: { key: 'enquiries', label: 'Admission enquiry', plural: 'Admission enquiries', module: 'enquiries', titleField: 'studentName' },
  contact_enquiries: { key: 'contact_enquiries', label: 'Contact enquiry', plural: 'Contact enquiries', module: 'contact_enquiries', titleField: 'name' },
  users: { key: 'users', label: 'User', plural: 'Users', module: 'users', titleField: 'name' },
  settings: { key: 'settings', label: 'Settings', plural: 'Settings', module: 'settings', titleField: 'key' },
};

export function resourceLabel(key) {
  return RESOURCES[key]?.plural || SPECIAL[key]?.plural || key;
}

export function optionLabel(options = [], value) {
  const o = options.find((x) => (Array.isArray(x) ? x[0] : x) === value);
  return o ? (Array.isArray(o) ? o[1] : o) : value;
}
