import { route, HttpError } from '@/lib/api.js';
import { Vacancy, VacancySubscriber } from '@/models/index.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';
import { env } from '@/lib/env.js';
import { vacancyState } from '@/lib/careers.js';
import { unsubToken } from '@/lib/tenderMail.js';
import { fmtDateTime } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

const unsub = (email) => `${env.SITE_URL}/api/public/vacancy-subscribe?email=${encodeURIComponent(email)}&token=${unsubToken(`vacancy:${email}`)}`;

// Hourly cron (same CRON_SECRET as tenders):  curl -fsS -H "x-cron-key: $CRON_SECRET" https://your-site/api/cron/careers
// 1) emails subscribers once per newly published open vacancy; 2) emails HR once when a vacancy closes within 3 days.
export const GET = route(async ({ req }) => {
  if (!env.CRON_SECRET) throw new HttpError(404, 'Not found.');
  if (req.headers.get('x-cron-key') !== env.CRON_SECRET) throw new HttpError(403, 'Forbidden.');
  const settings = await getSiteSettings();
  const name = settings.general.schoolName || 'School';
  const now = new Date();
  let alerts = 0, reminders = 0;

  const fresh = await Vacancy.find({ published: true, alertSentAt: null, publishDate: { $lte: now }, closingDate: { $gte: now } }).limit(20).lean();
  if (fresh.length) {
    const subs = await VacancySubscriber.find().lean();
    for (const v of fresh) {
      if (vacancyState(v) !== 'open') continue;
      for (const s of subs) {
        await sendMail({
          to: s.email, subject: `New vacancy: ${v.title}`,
          html: `<p>${esc(name)} has published a new vacancy.</p><p><b>${esc(v.title)}</b> (${esc(v.department)}, ${esc(v.jobType)})<br>Last date: ${esc(fmtDateTime(v.closingDate))}</p><p><a href="${env.SITE_URL}/careers/${v.slug}">View and apply</a></p><p style="font-size:12px;color:#666"><a href="${unsub(s.email)}">Unsubscribe</a></p>`,
          text: `${name} has published a new vacancy: ${v.title}\nLast date: ${fmtDateTime(v.closingDate)}\n${env.SITE_URL}/careers/${v.slug}\n\nUnsubscribe: ${unsub(s.email)}`,
        });
        alerts++;
      }
      await Vacancy.updateOne({ _id: v._id }, { $set: { alertSentAt: now } });
    }
  }

  const soon = await Vacancy.find({ published: true, reminderSentAt: null, closingDate: { $gte: now, $lte: new Date(now.getTime() + 3 * 86400000) } }).limit(20).lean();
  for (const v of soon) {
    await sendMail({
      to: adminRecipients(settings), subject: `Vacancy closing soon: ${v.title}`,
      html: `<p>The vacancy <b>${esc(v.title)}</b> closes on <b>${esc(fmtDateTime(v.closingDate))}</b>. Review the applications in Admin → Job applications.</p>`,
      text: `Vacancy ${v.title} closes on ${fmtDateTime(v.closingDate)}.`,
    });
    await Vacancy.updateOne({ _id: v._id }, { $set: { reminderSentAt: now } });
    reminders++;
  }
  return { ok: true, alerts, reminders };
});
