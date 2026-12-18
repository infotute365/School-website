// Client-safe definitions of the two public forms (rendered by the UI, validated again on the server).
import { CLASS_OPTIONS, GENDERS } from './resources.js';

export const ADMISSION_FIELDS = [
  { name: 'studentName', label: 'Student name', type: 'text', required: true, max: 100 },
  { name: 'dob', label: 'Date of birth', type: 'date', required: true },
  { name: 'gender', label: 'Gender', type: 'select', options: GENDERS, required: true },
  { name: 'applyingClass', label: 'Applying for class', type: 'select', options: CLASS_OPTIONS, required: true },
  { name: 'guardianName', label: 'Parent / guardian name', type: 'text', required: true, max: 100 },
  { name: 'phone', label: 'Contact number', type: 'tel', required: true },
  { name: 'email', label: 'Email address', type: 'email', required: true },
  { name: 'address', label: 'Present address', type: 'textarea', rows: 3, required: true, max: 500 },
  { name: 'previousSchool', label: 'Previous school (if any)', type: 'text', max: 150 },
  { name: 'message', label: 'Additional message', type: 'textarea', rows: 3, max: 1000 },
];

export const CONTACT_FIELDS = [
  { name: 'name', label: 'Your name', type: 'text', required: true, max: 100 },
  { name: 'email', label: 'Email address', type: 'email', required: true },
  { name: 'phone', label: 'Phone (optional)', type: 'tel' },
  { name: 'subject', label: 'Subject', type: 'text', max: 150 },
  { name: 'message', label: 'Message', type: 'textarea', rows: 5, required: true, max: 2000 },
];
