// Vacancy status is derived from the dates; applications follow a simple hiring pipeline. Pure module (safe for client components).
export const VACANCY_STATES = {
  upcoming: { label: 'Upcoming', tone: 'orange' },
  open: { label: 'Open', tone: 'green' },
  closed: { label: 'Closed', tone: 'red' },
};
export const VACANCY_CLASS = { upcoming: 'bg-amber-600', open: 'bg-emerald-600', closed: 'bg-red-700' };
export const VACANCY_DEPARTMENTS = ['Teaching', 'Non-teaching', 'Administration', 'Sports and activities', 'Other'];
export const VACANCY_TYPES = ['Full time', 'Part time', 'Contract', 'Visiting'];
export const APPLICATION_STATUSES = [['new', 'New'], ['shortlisted', 'Shortlisted'], ['interview', 'Interview'], ['selected', 'Selected'], ['rejected', 'Rejected']];

export function vacancyState(v, now = new Date()) {
  const close = v.closingDate ? new Date(v.closingDate) : null;
  if (close && close < now) return 'closed';
  if (v.publishDate && new Date(v.publishDate) > now) return 'upcoming';
  return 'open';
}
export function vacancyDaysLeft(v, now = new Date()) {
  if (!v.closingDate) return null;
  return Math.ceil((new Date(v.closingDate) - now) / 86400000);
}
export const vacancyClosingSoon = (v, now = new Date()) => vacancyState(v, now) === 'open' && vacancyDaysLeft(v, now) !== null && vacancyDaysLeft(v, now) <= 3;

/** Text for the email sent to a candidate when the school changes their application status. */
export function statusMessage(status, post) {
  const p = post || 'the position you applied for';
  return ({
    shortlisted: `Your application for ${p} has been shortlisted. We will contact you shortly about the next steps.`,
    interview: `You are invited for an interview for ${p}. The school office will contact you with the date and time.`,
    selected: `Congratulations! You have been selected for ${p}. The school office will contact you with the next steps.`,
    rejected: `Thank you for applying for ${p}. After careful consideration we will not be taking your application forward at this time. We wish you the very best.`,
  })[status] || '';
}
