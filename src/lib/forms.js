// Client-safe definitions of the two public forms (rendered by the UI, validated again on the server).
import { CLASS_OPTIONS, GENDERS } from './resources.js';

export const HEAR_ABOUT = ['Friends / Relatives', 'Newspaper / Advertisement', 'Social Media (Facebook / Instagram)', 'School Website / Google Search', 'Hoarding / Banner', 'School Event / Walk-in', 'Other'].map((x) => [x, x]);

// Layout used to render the form (section headings + fields). `wide` = full row.
export const ADMISSION_LAYOUT = [
  { section: '1. Student Details' },
  { name: 'studentName', label: 'Student’s Full Name', type: 'text', required: true, max: 100, wide: true, placeholder: 'Enter full name' },
  { name: 'dob', label: 'Date of Birth', type: 'date', required: true },
  { name: 'gender', label: 'Gender', type: 'select', options: GENDERS, required: true, placeholder: 'Select gender' },
  { name: 'applyingClass', label: 'Class Applying For', type: 'select', options: CLASS_OPTIONS, required: true, placeholder: 'Select class' },
  { name: 'previousSchool', label: 'Previous School', type: 'text', max: 150, placeholder: 'Name of previous school (if any)' },
  { name: 'address', label: 'Student’s Residential Address', type: 'textarea', rows: 3, required: true, max: 500, wide: true, placeholder: 'House number, locality, city, PIN code' },
  { section: '2. Parent / Guardian Details' },
  { name: 'fatherName', label: 'Father’s Name', type: 'text', required: true, max: 100 },
  { name: 'motherName', label: 'Mother’s Name', type: 'text', required: true, max: 100 },
  { name: 'phone', label: 'Contact Number', type: 'mobile', required: true, placeholder: '10-digit mobile number', hint: 'Enter a 10-digit Indian mobile number.' },
  { name: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'name@example.com' },
  { name: 'guardianName', label: 'Guardian’s Name (if applicable)', type: 'text', max: 100, wide: true, placeholder: 'Optional' },
  { section: '3. Additional Information' },
  { name: 'hearAbout', label: 'How did you hear about our school?', type: 'select', options: HEAR_ABOUT, placeholder: 'Select an option' },
  { name: 'message', label: 'Any other information', type: 'textarea', rows: 1, max: 1000, wide: false, placeholder: 'Optional' },
  { name: 'declaration', label: 'I declare that the information provided in this form is true and correct to the best of my knowledge. I understand that this is an admission enquiry/registration and does not guarantee admission.', type: 'checkbox', required: true, wide: true, bare: true },
];
// Plain field list (no section headings) used for server-side validation
export const ADMISSION_FIELDS = ADMISSION_LAYOUT.filter((f) => !f.section);

export const CONTACT_FIELDS = [
  { name: 'name', label: 'Your name', type: 'text', required: true, max: 100 },
  { name: 'email', label: 'Email address', type: 'email', required: true },
  { name: 'phone', label: 'Phone (optional)', type: 'tel' },
  { name: 'subject', label: 'Subject', type: 'text', max: 150 },
  { name: 'message', label: 'Message', type: 'textarea', rows: 5, required: true, max: 2000 },
];

// Public "join / update your details" form for alumni. Entries are saved hidden until an admin approves them.
export const ALUMNI_FIELDS = [
  { name: 'name', label: 'Full name', type: 'text', required: true, max: 120 },
  { name: 'batch', label: 'Batch (year you passed out)', type: 'select', required: true, placeholder: 'Select year', options: Array.from({ length: 40 }, (_, i) => { const y = new Date().getFullYear() - i; return [String(y), String(y)]; }) },
  { name: 'profession', label: 'Profession / designation', type: 'text', max: 120 },
  { name: 'organisation', label: 'Organisation / institution', type: 'text', max: 150 },
  { name: 'city', label: 'City / country', type: 'text', max: 100 },
  { name: 'email', label: 'Email (private – for the school office only)', type: 'email', required: true },
  { name: 'phone', label: 'Phone (private, optional)', type: 'tel' },
  { name: 'linkedin', label: 'LinkedIn page link (optional)', type: 'url', placeholder: 'https://www.linkedin.com/in/…', webOnly: true },
  { name: 'facebook', label: 'Facebook page link (optional)', type: 'url', placeholder: 'https://www.facebook.com/…', webOnly: true },
  { name: 'instagram', label: 'Instagram page link (optional)', type: 'url', placeholder: 'https://www.instagram.com/…', webOnly: true },
  { name: 'message', label: 'Anything you would like to share, or what to update (optional)', type: 'textarea', rows: 3, max: 1000, wide: true },
  { name: 'declaration', label: 'I agree that the details I have given (except email and phone) may be shown on the school website after the school approves them.', type: 'checkbox', required: true },
];

// Public pre-bid query / expression of interest form on a tender page.
export const TENDER_QUERY_FIELDS = [
  { name: 'type', label: 'I want to', type: 'select', required: true, options: [['query', 'Ask a pre-bid query'], ['eoi', 'Express interest in this tender']] },
  { name: 'firm', label: 'Firm / organisation name', type: 'text', required: true, max: 150 },
  { name: 'name', label: 'Contact person', type: 'text', required: true, max: 100 },
  { name: 'phone', label: 'Mobile number', type: 'mobile', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'message', label: 'Your query or message', type: 'textarea', rows: 4, required: true, max: 2000, wide: true },
];
// Public job application form (CV is a separate file field handled by the multipart route).
export const JOB_APPLY_FIELDS = [
  { name: 'name', label: 'Full name', type: 'text', required: true, max: 100 },
  { name: 'phone', label: 'Mobile number', type: 'mobile', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'qualification', label: 'Highest qualification', type: 'text', required: true, max: 200, placeholder: 'M.Sc. Mathematics, B.Ed.' },
  { name: 'experience', label: 'Experience (years)', type: 'text', max: 40 },
  { name: 'currentOrg', label: 'Present school / organisation (optional)', type: 'text', max: 150 },
  { name: 'cv', label: 'CV / resume (PDF or Word, up to 5 MB)', type: 'file', required: true, wide: true, accept: '.pdf,.doc,.docx' },
  { name: 'coverNote', label: 'Cover note (optional)', type: 'textarea', rows: 3, max: 1500, wide: true },
];
export const VACANCY_SUBSCRIBE_FIELDS = [
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'name', label: 'Name (optional)', type: 'text', max: 100 },
];
export const TENDER_SUBSCRIBE_FIELDS = [
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'name', label: 'Name or firm (optional)', type: 'text', max: 100 },
];
