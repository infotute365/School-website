// Seeds roles, demo content and the first Super Admin.
//   npm run seed            – only runs on an empty database
//   npm run seed -- --reset – WIPES the database first (asks for no confirmation: use on fresh installs only)
// Env: MONGODB_URI (required), SEED_ADMIN_EMAIL (default admin@example.com), SEED_ADMIN_PASSWORD (optional; random if unset)
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import * as M from '../src/models/index.js';
import { DEFAULT_ROLES } from '../src/lib/permissions.js';
import { newSection } from '../src/lib/sections.js';
import { slugify } from '../src/lib/utils.js';

for (const f of ['.env.local', '.env']) {
  if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
}
if (!process.env.MONGODB_URI) { console.error('MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.'); process.exit(1); }

const reset = process.argv.includes('--reset');
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
if (await M.AdminUser.countDocuments() && !reset) { console.error('The database already has users. Use --reset to wipe it, or create-admin to add a user.'); process.exit(1); }
if (reset) { for (const m of Object.values(mongoose.models)) await m.deleteMany({}); console.log('Database cleared.'); }

const D = (offset) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + offset); return d; };
const withSlug = (arr, key = 'title') => arr.map((x) => ({ ...x, slug: slugify(x[key]) }));
const p = (...t) => t.map((x) => `<p>${x}</p>`).join('');
const demo = (n) => `/demo/${n}.svg`;

// ---- roles
for (const [key, r] of Object.entries(DEFAULT_ROLES)) await M.Role.create({ key, name: r.name, description: r.description, permissions: r.permissions, system: true });

// ---- super admin
const email = (process.env.SEED_ADMIN_EMAIL || 'admin@example.com').toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url') + '7a';
await M.AdminUser.create({ name: 'Super Admin', email, passwordHash: await bcrypt.hash(password, 12), role: 'super_admin', mustChangePassword: true });

// ---- settings
const SCHOOL = 'Greenfield Public School';
await M.WebsiteSettings.create({
  key: 'main',
  general: { schoolName: SCHOOL, shortName: 'GPS', tagline: 'Nurturing minds, building character', logo: '', favicon: '', affiliation: 'Affiliated to CBSE (demo text – replace with your affiliation number)', established: '1998', academicYear: '2026-27', admissionOpen: true, admissionNotice: 'Admissions open for 2027-28 – apply online today', cookieEnabled: true, cookieText: 'We use essential cookies to make this site work. By continuing you agree to our Privacy Policy.', whatsappEnabled: true },
  contact: { address: '12 School Road, Civil Lines,\nYour City, State – 000000', email: 'info@example.com', phone: '+91 00000 00000', phone2: '', whatsapp: '910000000000', officeHours: 'Mon–Sat, 8:00 am – 3:00 pm', mapEmbed: '', mapLink: '' },
  social: { facebook: 'https://www.facebook.com/', instagram: 'https://www.instagram.com/', youtube: 'https://www.youtube.com/', twitter: '', linkedin: '' },
  nav: { items: [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about', children: [{ label: 'About Us', href: '/about' }, { label: 'Chairman’s Message', href: '/chairman-message' }, { label: 'Principal’s Message', href: '/principal-message' }, { label: 'All Leadership Messages', href: '/leadership' }, { label: 'Student Council', href: '/student-council' }, { label: 'Alumni', href: '/alumni' }] },
    { label: 'Academics', href: '', children: [{ label: 'Teachers', href: '/teachers' }, { label: 'Staff', href: '/staff' }, { label: 'Toppers', href: '/toppers' }, { label: 'Awards & Achievements', href: '/achievements' }, { label: 'Fee Structure', href: '/fee-structure' }, { label: 'Academic Calendar', href: '/academic-calendar' }] },
    { label: 'Admissions', href: '', children: [{ label: 'Admission Information', href: '/admission-information' }, { label: 'Admission Enquiry', href: '/admission-enquiry' }] },
    { label: 'Notices', href: '/notices' }, { label: 'Tenders', href: '/tenders' }, { label: 'Careers', href: '/careers' }, { label: 'Events', href: '/events' }, { label: 'Gallery', href: '/gallery' }, { label: 'News', href: '/news' },
    { label: 'Mandatory Documents', href: '/documents' }, { label: 'Contact', href: '/contact' },
  ] },
  footer: {
    about: `${SCHOOL} is a co-educational day school committed to academic excellence, strong values and all-round development.`,
    columns: [
      { title: 'Quick links', links: [{ label: 'About Us', href: '/about' }, { label: 'Notice Board', href: '/notices' }, { label: 'Events', href: '/events' }, { label: 'Gallery', href: '/gallery' }] },
      { title: 'Admissions', links: [{ label: 'Admission Information', href: '/admission-information' }, { label: 'Admission Enquiry', href: '/admission-enquiry' }, { label: 'Mandatory Documents', href: '/documents' }] },
      { title: 'Legal', links: [{ label: 'Privacy Policy', href: '/privacy-policy' }, { label: 'Terms & Conditions', href: '/terms-and-conditions' }, { label: 'Contact', href: '/contact' }] },
    ],
    copyright: `© ${new Date().getFullYear()} ${SCHOOL}. All rights reserved.`,
  },
});
await M.SEOSettings.create({ key: 'main', titleTemplate: `%s | ${SCHOOL}`, defaultTitle: `${SCHOOL} – Quality education, strong values`, defaultDescription: `${SCHOOL}: admissions, notices, events, gallery and everything for parents and students.`, keywords: 'school, admissions, CBSE, education', ogImage: demo('campus'), robotsIndex: true, overrides: [] });
await M.FacebookSettings.create({ key: 'main', enabled: false, pageId: '', pageUrl: 'https://www.facebook.com/', postLimit: 6, lastStatus: 'not_configured' });

// ---- content
await M.Banner.insertMany([
  { image: demo('banner-1'), title: `Welcome to ${SCHOOL}`, subtitle: 'A caring community where every child is inspired to learn, lead and shine.', buttonText: 'About our school', buttonLink: '/about', tag: 'Learning • Growth • Community', body: 'A caring community where every child is inspired to learn, lead and shine.', button2Text: 'Our gallery', button2Link: '/gallery', active: true, order: 0, placement: 'home' },
  { image: demo('banner-2'), title: 'Admissions Open', subtitle: 'Nursery to Class 12 – send an online enquiry in two minutes.', buttonText: 'Apply now', buttonLink: '/admission-enquiry', active: true, order: 1, placement: 'home' },
  { image: demo('banner-3'), title: 'Celebrating every talent', subtitle: 'Annual day, sports, science fairs and cultural programmes all year round.', buttonText: 'See the gallery', buttonLink: '/gallery', active: true, order: 2, placement: 'home' },
]);
await M.Leader.insertMany([
  { slug: 'chairman', order: 0, photo: demo('chairman'), name: 'Mr. A. B. Sharma', designation: 'Chairman', qualification: 'M.B.A., Founder Chairman', quote: 'Education is not merely about academic excellence; it is about shaping character, inspiring dreams and preparing young minds to become responsible citizens of tomorrow.', showOnHome: true, published: true, message: p('Dear parents and students,', 'Since our founding we have believed that education is more than examinations. It is the shaping of character, curiosity and compassion.', 'We invest steadily in our teachers, laboratories and learning spaces so that every child finds the support and the challenge they need.', 'I warmly invite you to be part of the Greenfield family.') },
  { slug: 'principal', order: 1, photo: demo('principal'), name: 'Mrs. R. K. Verma', designation: 'Principal', qualification: 'M.A. (English), M.Ed.', quote: 'We celebrate effort as much as achievement, and every child is unique and deserves equal opportunities to learn, grow and excel.', showOnHome: true, published: true, message: p('Dear students, parents and guardians,', 'At Greenfield we celebrate effort as much as achievement. Our classrooms encourage questions, teamwork and independent thinking.', 'Together with our dedicated faculty and engaged parents, we aim to prepare confident, responsible young citizens.', 'Thank you for your trust in us.') },
  { slug: 'vice-principal', order: 2, photo: demo('teacher-3'), name: 'Ms. Priya Nair', designation: 'Vice Principal', qualification: 'M.A., B.Ed.', quote: '', showOnHome: true, published: true, message: p('Dear students and parents,', 'Discipline, kindness and curiosity are the habits we nurture every single day. (Demo entry – add, edit or delete leaders under Leadership messages in the admin panel.)') },
]);

await M.Vacancy.insertMany(withSlug([
  { title: 'PGT Mathematics', department: 'Teaching', jobType: 'Full time', posts: 2, qualification: 'M.Sc. Mathematics with B.Ed.', experience: '3+ years', description: p('Applications are invited for the post of PGT Mathematics. Attach your CV and a recent photograph.'), publishDate: D(-5), closingDate: D(10), published: true },
  { title: 'Front Office Executive', department: 'Administration', jobType: 'Full time', posts: 1, qualification: 'Graduate with good communication skills', description: p('Front office executive to manage reception and enquiries.'), publishDate: D(-2), closingDate: D(20), published: true },
]));
await M.Tender.insertMany(withSlug([
  { tenderNo: 'GPS/T/2026/07', title: 'Supply of school uniforms', category: 'Supplies', description: p('Tenders are invited from reputed suppliers for the supply of school uniforms for the 2027-28 session. Sealed bids must reach the school office before the closing date and time.'), publishDate: D(-5), queryDate: D(3), closingDate: D(6), openingDate: D(7), estimatedValue: '₹ 4,50,000', emd: '₹ 9,000', fee: '₹ 500', contact: 'School office, 0361-0000000', documents: [], corrigenda: [], published: true },
  { tenderNo: 'GPS/T/2026/06', title: 'Science laboratory renovation', category: 'Works', description: p('Item-rate tender for the renovation of the senior science laboratory.'), publishDate: D(-12), closingDate: D(18), estimatedValue: '₹ 12,00,000', documents: [], corrigenda: [{ date: D(-3), text: 'Closing date extended by 7 days.' }], published: true },
  { tenderNo: 'GPS/T/2026/05', title: 'Annual maintenance of CCTV cameras', category: 'Services', description: p('Annual maintenance contract for the campus CCTV system.'), publishDate: D(-40), closingDate: D(-25), outcome: 'awarded', awardee: 'Sample Security Systems', awardAmount: '₹ 85,000', awardDate: D(-20), documents: [], corrigenda: [], published: true },
  { tenderNo: 'GPS/T/2026/04', title: 'Supply of bus tyres', category: 'Supplies', description: p('Supply of tyres for school buses.'), publishDate: D(-60), closingDate: D(-45), documents: [], corrigenda: [], published: true },
]));

await M.Notice.insertMany(withSlug([
  { title: 'Circular: school timings for winter', category: 'Circular', description: p('School timings for the winter months are 9:00 am to 3:00 pm.'), publishDate: D(-2), published: true },
  { title: 'Admissions open for the 2027-28 session', category: 'Admission', description: p('Registrations are open for Nursery to Class 9 and Class 11. Please submit the online admission enquiry; our office will contact you.'), publishDate: D(-3), important: true, pinned: true, published: true },
  { title: 'Winter vacation schedule', category: 'Holiday', description: p('The school will remain closed for winter vacation as per the academic calendar. Classes resume on the date shown in the calendar.'), publishDate: D(-6), published: true },
  { title: 'Half-yearly examination date sheet', category: 'Examination', description: p('The date sheet for classes 6 to 12 is available at the school office. Students must carry their admit cards.'), publishDate: D(-12), expiryDate: D(-1), published: true },
  { title: 'Parent-teacher meeting – Classes 1 to 5', category: 'Academic', description: p('Parents are requested to meet class teachers between 9 am and 12 noon. Please bring the student diary.'), publishDate: D(-1), expiryDate: D(20), important: true, published: true },
  { title: 'Fee payment reminder', category: 'Fee', description: p('Parents are requested to clear the quarterly fee before the due date to avoid late charges.'), publishDate: D(-20), expiryDate: D(10), published: true },
  { title: 'School bus route changes', category: 'Transport', description: p('Revised pick-up timings are effective from next Monday. Details are with the transport in-charge.'), publishDate: D(-9), published: true },
  { title: 'Inter-house quiz competition', category: 'Event', description: p('Registrations for the inter-house quiz close this week. Contact your house master.'), publishDate: D(-2), published: true },
]));

const albums = await M.GalleryAlbum.insertMany(withSlug([
  { title: 'Annual Day', category: 'Annual Function', description: 'Highlights from our annual function.', eventDate: D(-60), cover: demo('gallery-7'), featured: true, published: true },
  { title: 'Sports Day', category: 'Sports Day', description: 'Track events, relay races and team spirit.', eventDate: D(-90), cover: demo('gallery-1'), featured: true, published: true },
  { title: 'Science Exhibition', category: 'Other Activities', description: 'Student projects and working models.', eventDate: D(-30), cover: demo('gallery-3'), featured: false, published: true },
  { title: 'Our Campus', category: 'School Infrastructure', description: 'Classrooms, labs, library and playground.', eventDate: D(-200), cover: demo('gallery-5'), featured: false, published: true },
]));
const picks = [[0, [7, 4, 2]], [1, [1, 6, 10]], [2, [3, 9]], [3, [5, 8, 10]]];
for (const [ai, nums] of picks) {
  let o = 0;
  for (const n of nums) await M.GalleryImage.create({ album: albums[ai]._id, type: 'image', url: demo('gallery-' + n), thumb: demo('gallery-' + n), caption: `${albums[ai].title} – photo ${o + 1}`, order: o++ });
}
await M.GalleryImage.create({ album: albums[0]._id, type: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', caption: 'Sample video link – replace with your own', order: 9 });

await M.Event.insertMany(withSlug([
  { title: 'Annual Sports Meet', category: 'Sports Day', date: D(21), endDate: D(22), time: '8:30 am', location: 'School Ground', banner: demo('event-1'), description: p('Two days of track and field events, house marches and prize distribution.'), photos: [demo('gallery-1')], published: true },
  { title: 'Science & Innovation Fair', category: 'Competitions', date: D(35), time: '10:00 am', location: 'Main Auditorium', banner: demo('event-2'), description: p('Students showcase experiments and working models. Parents are welcome.'), published: true },
  { title: 'Republic Day Celebration', category: 'Republic Day', date: D(41), time: '8:00 am', location: 'School Assembly Ground', banner: demo('event-3'), description: p('Flag hoisting, march past and cultural programme.'), published: true },
  { title: 'Annual Day', category: 'Annual Function', date: D(-60), time: '5:00 pm', location: 'Main Auditorium', banner: demo('event-4'), description: p('A memorable evening of music, dance and drama by our students.'), photos: [demo('gallery-7'), demo('gallery-4')], published: true },
  { title: 'Educational Tour to the Science Centre', category: 'Educational Tours', date: D(-25), location: 'City Science Centre', banner: demo('event-2'), description: p('Classes 6–8 visited the science centre for a day of hands-on learning.'), published: true },
]));
await M.News.insertMany(withSlug([
  { title: 'Students shine at district science olympiad', date: D(-4), image: demo('news-1'), summary: 'Twelve Greenfield students qualified for the state round.', content: p('Twelve students from classes 8 to 10 qualified for the state round of the science olympiad after an excellent performance at district level.'), published: true },
  { title: 'New computer lab inaugurated', date: D(-15), image: demo('news-2'), summary: 'A modern lab with 40 workstations is now open.', content: p('The new computer lab was inaugurated by our Chairman. It will support coding, robotics and digital-literacy classes.'), published: true },
  { title: 'Inter-school football tournament', date: D(-28), image: demo('news-3'), summary: 'Our under-16 team reached the finals.', content: p('The team displayed superb teamwork and finished as runners-up in a closely fought final.'), published: true },
  { title: 'Plantation drive on Environment Day', date: D(-40), image: demo('news-4'), summary: 'Students planted over 200 saplings on campus.', content: p('Students and teachers planted saplings and pledged to look after them through the year.'), published: true },
]));

const T = [
  ['Mrs. Sunita Rao', 'Senior Mathematics Teacher', 'Mathematics', 'Mathematics', 'M.Sc., B.Ed.', '18 years'], ['Mr. Anil Mehta', 'PGT Physics', 'Physics', 'Science', 'M.Sc., B.Ed.', '14 years'],
  ['Ms. Priya Nair', 'PGT English', 'English', 'Languages', 'M.A., B.Ed.', '11 years'], ['Mr. Rahul Khanna', 'PGT Computer Science', 'Computer Science', 'Computer', 'M.C.A., B.Ed.', '9 years'],
  ['Mrs. Kavita Joshi', 'TGT Hindi', 'Hindi', 'Languages', 'M.A., B.Ed.', '16 years'], ['Mr. Imran Qureshi', 'TGT Social Science', 'Social Science', 'Humanities', 'M.A., B.Ed.', '12 years'],
  ['Ms. Neha Gupta', 'PGT Chemistry', 'Chemistry', 'Science', 'M.Sc., B.Ed.', '8 years'], ['Mr. Suresh Pillai', 'Physical Education Teacher', 'Physical Education', 'Sports', 'M.P.Ed.', '15 years'],
];
await M.Teacher.insertMany(T.map(([name, designation, subject, department, qualification, experience], i) => ({ name, slug: slugify(name), designation, subject, department, qualification, experience, photo: demo('teacher-' + (i + 1)), bio: p(`${name} teaches ${subject} and is known for patient, practical teaching. (Demo profile – edit or replace.)`), showContact: false, featured: i < 4, order: i, published: true })));
await M.Staff.insertMany([
  ['Mr. Dinesh Kumar', 'Office Superintendent', 'Administration'], ['Ms. Pooja Singh', 'Accountant', 'Accounts'], ['Mrs. Meera Das', 'Librarian', 'Library'], ['Mr. Ramesh Yadav', 'Lab Assistant', 'Science Labs'], ['Mr. Harish Patel', 'Transport In-charge', 'Transport'],
].map(([name, designation, department], i) => ({ name, designation, department, description: '', order: i, published: true })));

const SESSION = '2025-26'; // demo council: set to your current academic year to show it as the current council
await M.CouncilMember.insertMany([
  ['Head Boy', 'Aarav Sharma', 'XII A', true], ['Head Girl', 'Ananya Verma', 'XII B', true],
  ['Vice Head Boy', 'Rohan Mehta', 'XI A'], ['Vice Head Girl', 'Ishita Rao', 'XI C'], ['Cultural Secretary', 'Kabir Sen', 'X A'], ['Co-Cultural Secretary', 'Ira Das', 'IX B'],
  ['Games Captain', 'Dev Saha', 'XI B'], ['Co-Games Captain', 'Meera Bora', 'X C'],
].map(([post, name, className, featured], i) => ({ session: SESSION, category: 'seniors', post, name, className, featured: !!featured, order: i, published: true })));
await M.Alumnus.insertMany([
  ['Rohan Das', 2012, 'Software Engineer', 'Demo Technologies', 'Bengaluru', true], ['Meera Bora', 2015, 'Doctor', 'City Hospital', 'Guwahati'], ['Aman Roy', 2010, 'Civil Servant', 'Government of India', 'New Delhi'], ['Priya Nath', 2018, 'Designer', 'Studio Nine', 'Pune'],
].map(([name, batch, profession, organisation, city, featured], i) => ({ slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), role: ['President', 'Secretary', 'Treasurer'][i] || '', term: i < 3 ? '2026–28' : '', name, batch, profession, organisation, city, featured: !!featured, bio: i === 0 ? 'School gave me the confidence to dream big.' : '', linkedin: 'https://www.linkedin.com/', source: 'admin', order: i, published: true })));

await M.Topper.insertMany([
  ['Aarav Sharma', 'Class 12 (Science)', '98.2%', 1, 4], ['Ananya Verma', 'Class 12 (Commerce)', '97.4%', 2, 3], ['Rohan Mehta', 'Class 10', '98.8%', 1, 2], ['Ishita Rao', 'Class 10', '97.6%', 2, 1],
].map(([name, className, percentage, rank, ph]) => ({ name, className, percentage, rank, exam: 'Board Examination', academicYear: '2025-26', photo: demo('topper-' + ph), description: 'Demo entry – replace with your real toppers.', featured: true, published: true })));

const docStatus = ['available', 'available', 'available', 'available', 'available', 'available', 'updating', 'available', 'available', 'available', 'available', 'available', 'available', 'available'];
const { DOCUMENT_CATEGORIES } = await import('../src/lib/resources.js');
const YR = new Date().getUTCFullYear();
await M.Award.insertMany([
  ['Best CBSE School – North East', 'school', 'national', 'winner', YR, 'Greenfield Public School', 'Education Excellence Council', true],
  ['State Athletics Champions – 400m', 'sports', 'state', 'gold', YR, 'Aarav Sharma', 'State Sports Authority', false],
  ['Inter-school Art Competition', 'arts', 'district', 'winner', YR - 1, 'Ananya Verma (Class 9)', 'District Cultural Forum', false],
  ['National Science Olympiad', 'academic', 'national', 'silver', YR - 1, 'Rohan Mehta (Class 10)', 'Science Olympiad Foundation', false],
  ['Best Teacher Award', 'teacher', 'state', 'certificate', YR - 2, 'Demo Teacher', 'State Education Board', false],
  ['District Chess Champions', 'sports', 'district', 'gold', YR - 2, 'School chess team', 'District Chess Association', false],
].map(([title, category, level, rank, year, awardee, awardedBy, featured], i) => ({ title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), category, level, rank, year, awardee, awardedBy, featured, showOnHome: true, order: i, published: true, description: p('Demo entry – replace it from Awards & achievements in the admin panel.') })));

await M.MandatoryDocument.insertMany(DOCUMENT_CATEGORIES.map(([c], i) => ({ category: c, title: c, description: 'Upload the PDF from the admin panel (Mandatory documents).', file: '', publishDate: D(-100), docStatus: docStatus[i] || 'available', order: i, published: true })));

await M.CalendarEvent.insertMany([
  ['Winter vacation begins', 'holiday', 12, 24, 'School closed for winter break.'], ['Republic Day', 'holiday', 41, null, 'Flag hoisting at 8 am.'], ['Half-yearly examinations', 'exam', 5, 11, 'Classes 6–12. Date sheet on the notice board.'],
  ['Parent-teacher meeting (Classes 1–5)', 'ptm', 18, null, '9 am to 12 noon.'], ['Annual Sports Meet', 'activity', 21, 22, 'Track and field events and prize distribution.'], ['Science & Innovation Fair', 'activity', 35, null, 'Main Auditorium.'],
  ['Parent-teacher meeting (Classes 6–12)', 'ptm', 48, null, '9 am to 1 pm.'], ['Holi', 'holiday', 80, null, 'School closed.'], ['Final examinations begin', 'exam', 95, 110, 'Date sheet will be published in advance.'],
].map(([title, type, s, e, description]) => ({ title, type, startDate: D(s), endDate: e ? D(e) : undefined, description, published: true })));

// ---- pages
const S = (type, content = {}, style = {}) => { const s = newSection(type); Object.assign(s.content, content); Object.assign(s.style, style); return s; };
const home = [
  S('hero', { withNotices: true }),     // slider + Notice Board side by side
  S('newsEvents'),              // news + upcoming events side by side, right below the banner
  S('quickLinks'),
  S('welcome', { title: `Welcome to ${SCHOOL}`, body: p('For more than two decades we have helped children grow into confident, curious and compassionate individuals.', 'Our experienced teachers, safe campus and rich co-curricular programme give every learner room to flourish.'), image: demo('campus'), buttonText: 'Know more about us', buttonLink: '/about' }),
  S('messages'),
  S('stats', { eyebrow: 'Our achievements', title: 'Numbers that speak', items: [{ value: '1500+', label: 'Students', icon: '🎓' }, { value: '80+', label: 'Teachers', icon: '👩‍🏫' }, { value: '28', label: 'Years of excellence', icon: '🏆' }, { value: '98%', label: 'Board results', icon: '📈' }] }),
  S('calendar'), S('galleryFeatured'), S('toppers'), S('awards'), S('teachers'), S('facebook'), S('admissionCta'), S('contactMap'),
];
const about = [
  S('banner', { title: 'About Us', subtitle: `${SCHOOL} – our story, vision and values`, image: demo('campus') }),
  S('richText', { eyebrow: 'Who we are', title: 'Our story', body: p(`${SCHOOL} was founded in 1998 with a simple purpose: to give every child a happy, disciplined and enriching start in life.`, 'Today we are a co-educational school from Nursery to Class 12 with modern classrooms, science and computer labs, a library, sports facilities and a safe, green campus.') }),
  S('cards', { eyebrow: 'What guides us', title: 'Vision, mission & values', columns: '3', items: [{ icon: '🔭', title: 'Vision', text: 'To be a school where every learner discovers and develops their potential.', image: '', link: '' }, { icon: '🎯', title: 'Mission', text: 'To provide quality education in a caring, inclusive and innovative environment.', image: '', link: '' }, { icon: '💎', title: 'Values', text: 'Integrity, respect, curiosity, responsibility and service to society.', image: '', link: '' }] }),
  S('stats', { title: 'Our school at a glance' }),
  S('buttons', { items: [{ text: 'Admission Enquiry', link: '/admission-enquiry', variant: 'gold' }, { text: 'Contact Us', link: '/contact', variant: 'outline' }] }),
];
const admission = [
  S('banner', { title: 'Admissions', subtitle: 'Join the Greenfield family', image: demo('banner-2') }),
  S('richText', { eyebrow: 'How to apply', title: 'Admission information', body: p('Admissions are open from Nursery to Class 12, subject to availability of seats.') + '<ol><li>Submit the online <a href="/admission-enquiry">admission enquiry</a>.</li><li>Our office will contact you within two working days.</li><li>Visit the school with the documents listed below for an interaction and counselling.</li><li>Complete the registration and fee formalities.</li></ol>' + '<h3>Documents required</h3><ul><li>Birth certificate</li><li>Previous school report card and transfer certificate (where applicable)</li><li>Aadhaar card of the student and parents</li><li>Passport-size photographs</li></ul><p><em>Demo text – replace with your school’s own admission policy and age criteria.</em></p>' }),
  S('admissionCta'),
];
const blk = (kind, o = {}) => ({ kind, body: '', heading: '', level: 'h2', image: '', alt: '', caption: '', link: '', buttonText: '', buttonLink: '', buttonStyle: 'primary', tableTitle: '', tableSubtitle: '', tableStyle: 'gradient', zebra: true, footLeft: '', footRight: '', alertTone: 'warning', alertTitle: '', alertText: '', cards: [], rulesTitle: '', rulesCols: '2', rules: [], html: '', ...o });
const row = (layout, cols, o = {}) => ({ layout, gap: 'md', valign: 'start', col1: cols[0] || [], col2: cols[1] || [], col3: cols[2] || [], col4: cols[3] || [], ...o });
const fees = [
  S('banner', { title: 'Fee Structure', subtitle: 'Demo data – edit every figure from the page editor', image: demo('banner-2'), height: 'sm' }),
  S('container', { rows: [
    row('1', [[blk('alert', { alertTitle: 'Fees are received by the school’s bank on behalf of the Institution', alertText: 'No bills are issued. Parents/guardians should ensure timely payment.' })]]),
    row('1', [[blk('table', { table: { headers: [{ label: 'Class', sub: '', align: 'left', type: 'dot' }, { label: 'Annual fees', sub: '(per instalment)', align: 'center', type: 'currency' }, { label: 'Tuition fees', sub: '(per instalment)', align: 'center', type: 'currency' }, { label: 'Instalment', sub: 'period', align: 'center', type: 'badge' }],
      rows: [['KG', '9150', '', '3 Months'], ['I - III', '3630', '6300', '3 Months'], ['IV - V', '3640', '6300', '3 Months'], ['VI - VIII', '3680', '6300', '3 Months'], ['IX - X', '3775', '6300', '3 Months'], ['XI - XII (Science)', '8480', '8800', '4 Months']] }, footLeft: 'Fees cover twelve calendar months', footRight: 'Updated: 2025-26' })]]),
    row('2', [[blk('table', { tableStyle: 'cards', tableTitle: 'Instalment schedule', tableSubtitle: '(KG – X)', zebra: false, table: { headers: [{ label: 'Month', sub: '', align: 'left', type: 'text' }, { label: 'Dates', sub: '', align: 'center', type: 'text' }, { label: 'Classes', sub: '', align: 'right', type: 'badge' }], rows: [['April', '10th – 20th', 'KG to X'], ['July', '10th – 20th', 'KG to X'], ['October', '10th – 20th', 'KG to X'], ['January', '10th – 20th', 'KG to X']] } })],
      [blk('table', { tableStyle: 'minimal', tableTitle: 'Instalment schedule', tableSubtitle: '(XI – XII)', zebra: false, table: { headers: [{ label: 'Month', sub: '', align: 'left', type: 'text' }, { label: 'Classes', sub: '', align: 'right', type: 'badge' }], rows: [['June', 'XI & XII'], ['September', 'XI & XII'], ['December', 'XI & XII']] } }), blk('alert', { alertTone: 'info', alertTitle: 'Note: Science stream annual fees are higher due to laboratory resources.' })]]),
    row('1', [[blk('rules', { rulesTitle: 'Important fee rules & guidelines', rules: ['Fees cover twelve calendar months – no reduction for holidays or broken periods.', 'Late payment fine of Rs. 100/- will be levied on all late payments.', 'Students are liable to pay fees as long as their names are on the rolls.', 'Results will be withheld for students with outstanding dues.'].map((text) => ({ text })) })]]),
    row('1', [[blk('infoCards', { cards: [{ icon: '🏦', label: 'Bank', value: 'Your Bank Ltd.', sub: 'Main Branch', tone: 'blue' }, { icon: '💳', label: 'Payment mode', value: 'Bank deposit', sub: 'On behalf of the Institution', tone: 'green' }, { icon: '⚠', label: 'Late fee', value: '₹ 100', sub: 'Levied on late payments', tone: 'red' }] })]]),
  ] }, { bg: 'soft' }),
];
const legal = (title, body) => [S('richText', { eyebrow: 'Legal', title, body })];
const PAGES = [
  ['home', 'Home', home, { title: `${SCHOOL} – Quality education, strong values`, description: `Official website of ${SCHOOL}: admissions, notices, events and gallery.` }],
  ['about', 'About Us', about, { title: 'About Us', description: `Learn about ${SCHOOL}, our vision, mission and values.` }],
  ['admission-information', 'Admission Information', admission, { title: 'Admission Information', description: 'How to apply, documents required and admission process.' }],
  ['fee-structure', 'Fee Structure', fees, { title: 'Fee Structure', description: 'Class-wise fees, instalment schedule and payment rules.' }],
  ['privacy-policy', 'Privacy Policy', legal('Privacy Policy', p('This is a template. Replace it with your own policy reviewed by a legal adviser.', 'We collect only the information you submit through our enquiry and contact forms, and use it solely to respond to you. We do not sell personal data. Our website uses essential cookies only.', 'To request correction or deletion of your data, write to the school office.')), { title: 'Privacy Policy', description: 'How the school handles your personal information.' }],
  ['terms-and-conditions', 'Terms & Conditions', legal('Terms & Conditions', p('This is a template. Replace it with your own terms reviewed by a legal adviser.', 'The content of this website is provided for general information about the school. Information may change without notice. Using the site means you agree not to misuse it or attempt to disrupt its operation.')), { title: 'Terms & Conditions', description: 'Terms of use for the school website.' }],
];
for (const [slug, title, sections, seo] of PAGES) await M.Page.create({ slug, title, sections, seo, published: true, system: true });

console.log('\n✔ Demo content created.\n');
console.log('  Super Admin login');
console.log('  URL:      /admin/login');
console.log('  Email:    ' + email);
console.log('  Password: ' + password + (process.env.SEED_ADMIN_PASSWORD ? '  (from SEED_ADMIN_PASSWORD)' : '  (randomly generated – shown once)'));
console.log('  You will be asked to change this password at first sign-in.\n');
await mongoose.disconnect();
