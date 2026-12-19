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
