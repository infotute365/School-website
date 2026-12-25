import { route } from '@/lib/api.js';
import { CalendarEvent, Event } from '@/models/index.js';
import { getSiteSettings } from '@/lib/site.js';
import { sessionOf, inSession, overlapsSession } from '@/lib/session.js';

export const dynamic = 'force-dynamic';

const ymd = (d) => new Date(d).toISOString().slice(0, 10).replace(/-/g, '');
const esc = (s = '') => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Subscribe-able / downloadable iCalendar feed of the academic calendar.
export const GET = route(async () => {
  const settings = await getSiteSettings();
  const r = sessionOf(settings.general);
  const [cal, evs] = await Promise.all([CalendarEvent.find({ published: true, ...overlapsSession(r, 'startDate', 'endDate') }).sort({ startDate: 1 }).lean(), Event.find({ published: true, ...overlapsSession(r, 'date', 'endDate') }).select('title date endDate location').sort({ date: 1 }).lean()]);
  const rows = [...cal, ...evs.map((e) => ({ _id: e._id, title: e.title, startDate: e.date, endDate: e.endDate, description: e.location ? `Venue: ${e.location}` : '', type: 'event', updatedAt: e.updatedAt }))];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${esc(settings.general.schoolName)}//Academic Calendar//EN`, 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(settings.general.schoolName)} – Academic Calendar`];
  for (const r of rows) {
    const end = new Date(new Date(r.endDate || r.startDate).getTime() + 86400000); // DTEND is exclusive for all-day events
    lines.push('BEGIN:VEVENT', `UID:${r._id}@school-cms`, `DTSTAMP:${ymd(r.updatedAt || new Date())}T000000Z`, `DTSTART;VALUE=DATE:${ymd(r.startDate)}`, `DTEND;VALUE=DATE:${ymd(end)}`, `SUMMARY:${esc(r.title)}`, ...(r.description ? [`DESCRIPTION:${esc(r.description)}`] : []), `CATEGORIES:${esc(r.type)}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.join('\r\n'), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="academic-calendar.ics"' } });
}, { limit: { limit: 30, windowMs: 60 * 1000, key: 'ics' } });
