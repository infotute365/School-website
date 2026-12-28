import mongoose from 'mongoose';

const { Schema } = mongoose;
const { ObjectId, Mixed } = Schema.Types;
const T = { timestamps: true };

function define(name, schema) {
  return mongoose.models[name] || mongoose.model(name, schema);
}

// ---------------------------------------------------------------- users & roles
export const Role = define('Role', new Schema({
  key: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  permissions: [String],
  system: { type: Boolean, default: false },
}, T));

export const AdminUser = define('AdminUser', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, default: 'content_editor' }, // references Role.key
  active: { type: Boolean, default: true },
  mustChangePassword: { type: Boolean, default: false },
  failedAttempts: { type: Number, default: 0 },
  lockUntil: Date,
  lastLoginAt: Date,
  tokenVersion: { type: Number, default: 0 }, // bump to invalidate every session of this user
}, T));

// ---------------------------------------------------------------- settings (singletons)
const link = new Schema({ label: String, href: String }, { _id: false });
const navItem = new Schema({ label: String, href: String, children: [link] }, { _id: false });

export const WebsiteSettings = define('WebsiteSettings', new Schema({
  key: { type: String, default: 'main', unique: true },
  general: { type: Mixed, default: {} },
  contact: { type: Mixed, default: {} },
  social: { type: Mixed, default: {} },
  nav: { items: [navItem] },
  theme: { type: Mixed, default: {} },
  footer: { about: String, columns: [{ title: String, links: [link] }], copyright: String },
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const SEOSettings = define('SEOSettings', new Schema({
  key: { type: String, default: 'main', unique: true },
  titleTemplate: { type: String, default: '%s' },
  defaultTitle: String,
  defaultDescription: String,
  keywords: String,
  ogImage: String,
  googleVerification: String,
  robotsIndex: { type: Boolean, default: true },
  overrides: [{ path: String, title: String, description: String, ogImage: String }],
}, T));

export const FacebookSettings = define('FacebookSettings', new Schema({
  key: { type: String, default: 'main', unique: true },
  enabled: { type: Boolean, default: false },
  pageId: String,
  pageUrl: String,
  postLimit: { type: Number, default: 6 },
  accessTokenEnc: { type: String, select: false }, // AES-256-GCM, see lib/crypto.js
  lastStatus: { type: String, default: 'not_configured' },
  lastError: String,
  lastFetchedAt: Date,
  cache: { type: Mixed, default: [] },
}, T));

// ---------------------------------------------------------------- pages (builder)
export const Page = define('Page', new Schema({
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true }, // 'home' is "/"
  title: { type: String, required: true, trim: true },
  sections: { type: [Mixed], default: [] }, // live
  seo: { title: String, description: String, ogImage: String },
  published: { type: Boolean, default: true },
  system: { type: Boolean, default: false }, // system pages cannot be deleted
  draft: {
    exists: { type: Boolean, default: false },
    sections: { type: [Mixed], default: undefined },
    title: String,
    seo: { title: String, description: String, ogImage: String },
    savedAt: Date,
    savedBy: { type: ObjectId, ref: 'AdminUser' },
    savedByName: String,
    pendingRequest: { type: ObjectId, ref: 'ChangeRequest' },
    lastRejection: String,
  },
  publishedAt: Date,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

// ---------------------------------------------------------------- content collections
const pub = { type: Boolean, default: true, index: true };

export const Banner = define('Banner', new Schema({
  title: String, subtitle: String, image: { type: String, required: true }, focus: String,
  buttonText: String, buttonLink: String, tag: String, body: String, button2Text: String, button2Link: String,
  placement: { type: String, default: 'home', index: true },
  active: { type: Boolean, default: true }, order: { type: Number, default: 0 },
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

const noticeSchema = new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  category: { type: String, default: 'General', index: true },
  description: String,
  publishDate: { type: Date, default: Date.now, index: true },
  expiryDate: Date,
  attachment: String,
  important: { type: Boolean, default: false },
  pinned: { type: Boolean, default: false },
  published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T);
noticeSchema.index({ title: 'text', description: 'text' });
export const Notice = define('Notice', noticeSchema);

export const GalleryAlbum = define('GalleryAlbum', new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  category: { type: String, default: 'Other Activities', index: true },
  description: String,
  eventDate: Date,
  cover: String,
  featured: { type: Boolean, default: false },
  event: { type: ObjectId, ref: 'Event' },
  published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const GalleryImage = define('GalleryImage', new Schema({
  album: { type: ObjectId, ref: 'GalleryAlbum', required: true, index: true },
  type: { type: String, enum: ['image', 'video'], default: 'image' },
  url: { type: String, required: true }, // image URL, or YouTube/Vimeo/MP4 link for videos
  thumb: String,
  caption: { type: String, default: '' },
  description: { type: String, default: '' },
  order: { type: Number, default: 0 },
  pending: { type: Boolean, default: false, index: true }, // uploaded by an editor, awaiting approval
  uploadedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

const track = { type: String, unique: true, sparse: true };
const enquirySchema = new Schema({
  track,
  ref: { type: String, required: true, unique: true },
  studentName: { type: String, required: true, trim: true },
  dob: Date,
  gender: String,
  fatherName: { type: String, trim: true },
  motherName: { type: String, trim: true },
  guardianName: { type: String, trim: true },
  hearAbout: String,
  declaration: { type: Boolean, default: false },
  phone: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  address: String,
  applyingClass: { type: String, index: true },
  previousSchool: String,
  message: String,
  status: { type: String, enum: ['new', 'contacted', 'under_process', 'converted', 'rejected'], default: 'new', index: true },
  remarks: [{ text: String, by: String, status: String, public: Boolean, from: String, at: { type: Date, default: Date.now } }],
  ip: String,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T);
enquirySchema.index({ studentName: 'text', fatherName: 'text', motherName: 'text', guardianName: 'text', phone: 'text', ref: 'text' });
export const AdmissionEnquiry = define('AdmissionEnquiry', enquirySchema);

export const ContactEnquiry = define('ContactEnquiry', new Schema({
  track,
  name: { type: String, required: true }, email: { type: String, required: true }, phone: String,
  subject: String, message: { type: String, required: true },
  status: { type: String, enum: ['new', 'replied', 'closed'], default: 'new', index: true },
  remarks: [{ text: String, by: String, status: String, public: Boolean, from: String, at: { type: Date, default: Date.now } }],
  ip: String,
}, T));

// ---- Tendering
export const Tender = define('Tender', new Schema({
  tenderNo: { type: String, trim: true, index: true },
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  category: { type: String, default: 'Supplies', index: true },
  description: String,
  publishDate: { type: Date, default: Date.now, index: true },
  queryDate: Date,
  closingDate: { type: Date, index: true },
  openingDate: Date,
  estimatedValue: String, emd: String, fee: String, contact: String,
  documents: [{ _id: false, title: String, file: String }],
  corrigenda: [{ _id: false, date: Date, text: String, file: String }],
  outcome: { type: String, enum: ['', 'awarded', 'cancelled'], default: '' },
  awardee: String, awardAmount: String, awardDate: Date, awardNotice: String, cancelReason: String,
  alertSentAt: Date, reminderSentAt: Date, resultAlertSentAt: Date, // set by the cron job only
  published: pub,
  createdBy: { type: ObjectId, ref: 'User' }, updatedBy: { type: ObjectId, ref: 'User' },
}, T));

export const TenderQuery = define('TenderQuery', new Schema({
  track,
  tender: { type: ObjectId, ref: 'Tender', index: true }, tenderNo: String, tenderTitle: String,
  type: { type: String, enum: ['query', 'eoi'], default: 'query' },
  firm: String, name: { type: String, required: true }, email: { type: String, required: true }, phone: String,
  subject: String, message: { type: String, required: true },
  status: { type: String, enum: ['new', 'replied', 'closed'], default: 'new', index: true },
  remarks: [{ text: String, by: String, status: String, public: Boolean, from: String, at: { type: Date, default: Date.now } }],
  ip: String,
}, T));

export const TenderSubscriber = define('TenderSubscriber', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: String, ip: String,
}, T));

// ---- Careers
export const Vacancy = define('Vacancy', new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  department: { type: String, default: 'Teaching', index: true },
  jobType: { type: String, default: 'Full time' },
  posts: { type: Number, default: 1 },
  qualification: String, experience: String, pay: String, description: String,
  publishDate: { type: Date, default: Date.now, index: true },
  closingDate: { type: Date, index: true },
  attachment: String,
  alertSentAt: Date, reminderSentAt: Date, // set by the cron job only
  published: pub,
  createdBy: { type: ObjectId, ref: 'User' }, updatedBy: { type: ObjectId, ref: 'User' },
}, T));

export const JobApplication = define('JobApplication', new Schema({
  track,
  vacancy: { type: ObjectId, ref: 'Vacancy', index: true }, vacancyTitle: String, general: { type: Boolean, default: false },
  name: { type: String, required: true }, email: { type: String, required: true }, phone: { type: String, required: true },
  qualification: String, experience: String, currentOrg: String, coverNote: String,
  cvFile: String, cvName: String,
  status: { type: String, enum: ['new', 'shortlisted', 'interview', 'selected', 'rejected'], default: 'new', index: true },
  remarks: [{ text: String, by: String, status: String, public: Boolean, from: String, at: { type: Date, default: Date.now } }],
  ip: String,
}, T));

export const VacancySubscriber = define('VacancySubscriber', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: String, ip: String,
}, T));

export const Teacher = define('Teacher', new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  photo: String, designation: String, subject: { type: String, index: true }, department: { type: String, index: true },
  qualification: String, experience: String, bio: String, email: String, phone: String,
  showContact: { type: Boolean, default: false }, featured: { type: Boolean, default: false },
  order: { type: Number, default: 0 }, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const Staff = define('Staff', new Schema({
  name: { type: String, required: true, trim: true },
  photo: String, designation: String, department: String, description: String,
  order: { type: Number, default: 0 }, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

const messageSchema = () => new Schema({
  name: { type: String, required: true }, designation: String, photo: String,
  imageAlign: { type: String, enum: ['left', 'right', 'top'], default: 'left' },
  message: { type: String, required: true }, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T);
export const ChairmanMessage = define('ChairmanMessage', messageSchema());
export const PrincipalMessage = define('PrincipalMessage', messageSchema());

export const Leader = define('Leader', new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  designation: { type: String, trim: true },
  qualification: String,
  photo: String,
  quote: String,
  message: { type: String, required: true },
  showOnHome: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
  published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const MandatoryDocument = define('MandatoryDocument', new Schema({
  category: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: String,
  file: String,
  publishDate: Date,
  docStatus: { type: String, enum: ['available', 'updating', 'not_applicable'], default: 'available' },
  order: { type: Number, default: 0 }, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const Topper = define('Topper', new Schema({
  name: { type: String, required: true, trim: true },
  photo: String, academicYear: { type: String, required: true, index: true }, className: { type: String, required: true },
  exam: String, percentage: String, rank: { type: Number, default: 1 }, description: String,
  featured: { type: Boolean, default: false }, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const Award = define('Award', new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  category: { type: String, default: 'academic', index: true },
  level: { type: String, default: 'school', index: true },
  rank: { type: String, default: '' },
  year: { type: Number, required: true, index: true },
  date: Date, awardee: String, className: String, awardedBy: String,
  photo: String, photos: [String], description: String,
  featured: { type: Boolean, default: false }, showOnHome: { type: Boolean, default: true },
  order: { type: Number, default: 0 }, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const Alumnus = define('Alumnus', new Schema({
  name: { type: String, required: true, trim: true },
  batch: { type: Number, required: true, index: true },
  slug: { type: String, unique: true, sparse: true },
  role: String, term: String, story: String, achievements: String,
  photo: String, profession: String, organisation: String, city: String, bio: String,
  linkedin: String, facebook: String, instagram: String, youtube: String, twitter: String, website: String,
  featured: { type: Boolean, default: false }, order: { type: Number, default: 0 },
  // set for entries submitted through the public "Join / update" form (kept private, never shown)
  source: { type: String, default: 'admin', index: true }, email: String, phone: String, message: String, ip: String,
  published: pub, updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const CouncilMember = define('CouncilMember', new Schema({
  session: { type: String, required: true, index: true }, category: { type: String, default: 'seniors', index: true },
  post: { type: String, required: true, trim: true }, name: { type: String, required: true, trim: true }, className: String, photo: String,
  featured: { type: Boolean, default: false }, order: { type: Number, default: 0 }, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const Event = define('Event', new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  category: { type: String, default: 'Other Activities', index: true },
  date: { type: Date, required: true, index: true }, endDate: Date, time: String, location: String,
  banner: String, description: String, photos: [String], published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const News = define('News', new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  date: { type: Date, default: Date.now, index: true }, image: String, summary: String, content: String, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

export const CalendarEvent = define('CalendarEvent', new Schema({
  title: { type: String, required: true, trim: true },
  type: { type: String, enum: ['holiday', 'exam', 'ptm', 'activity', 'other'], default: 'activity', index: true },
  startDate: { type: Date, required: true, index: true }, endDate: Date, description: String, published: pub,
  updatedBy: { type: ObjectId, ref: 'AdminUser' },
}, T));

// ---------------------------------------------------------------- governance
export const ActivityLog = define('ActivityLog', new Schema({
  user: { type: ObjectId, ref: 'AdminUser' },
  userName: String,
  action: { type: String, index: true },
  resource: String,
  docId: String,
  summary: String,
  ip: String,
  at: { type: Date, default: Date.now, index: true },
}));

export const Revision = define('Revision', new Schema({
  resource: { type: String, required: true },
  docId: { type: String, required: true },
  title: String, // human-readable name of the item at that time
  label: String,
  action: String, // create | update | delete | publish | restore
  data: Mixed, // full snapshot of the document at that point
  by: { type: ObjectId, ref: 'AdminUser' },
  byName: String,
  at: { type: Date, default: Date.now },
}));
if (!Revision.schema.indexes().some(([k]) => k.resource === 1 && k.docId === 1 && k.at === -1)) Revision.schema.index({ resource: 1, docId: 1, at: -1 });

export const ChangeRequest = define('ChangeRequest', new Schema({
  resource: { type: String, required: true, index: true },
  docId: String,
  action: { type: String, enum: ['create', 'update', 'delete', 'reorder', 'publish-page', 'publish-photos'], required: true },
  data: Mixed, // proposed values (create/update) or proposed page snapshot (publish-page)
  summary: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  requestedBy: { type: ObjectId, ref: 'AdminUser' },
  requestedByName: String,
  reviewedBy: { type: ObjectId, ref: 'AdminUser' },
  reviewedByName: String,
  reviewNote: String,
  reviewedAt: Date,
}, T));

export const Counter = define('Counter', new Schema({ key: { type: String, unique: true }, seq: { type: Number, default: 0 } }));

// ---------------------------------------------------------------- registry (resource key → model)
export const MODELS = {
  banners: Banner, notices: Notice, albums: GalleryAlbum, teachers: Teacher, staff: Staff,
  leaders: Leader, documents: MandatoryDocument,
  toppers: Topper, awards: Award, alumni: Alumnus, council: CouncilMember, tenders: Tender, tender_queries: TenderQuery, vacancies: Vacancy, job_applications: JobApplication, events: Event, news: News, calendar: CalendarEvent,
  pages: Page, enquiries: AdmissionEnquiry, contact_enquiries: ContactEnquiry,
};

export async function nextSeq(key) {
  const c = await Counter.findOneAndUpdate({ key }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return c.seq;
}
