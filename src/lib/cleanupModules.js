// Client-safe list of the modules the clean-up screen can act on.
export const CLEAN_MODULES = [
  { key: 'notices', label: 'Notices', by: 'publish date' },
  { key: 'news', label: 'News & activities', by: 'news date' },
  { key: 'events', label: 'Events', by: 'event date' },
  { key: 'calendar', label: 'Academic calendar entries', by: 'start date' },
  { key: 'gallery', label: 'Gallery albums (and their photos)', by: 'album date' },
  { key: 'vacancies', label: 'Vacancies', by: 'publish date' },
  { key: 'applications', label: 'Job applications (and their CVs)', by: 'received date' },
  { key: 'tenders', label: 'Tenders', by: 'publish date' },
  { key: 'toppers', label: 'Toppers', by: 'academic year start' },
];
