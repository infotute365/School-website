import { route, HttpError } from '@/lib/api.js';
import { Tender, TenderSubscriber } from '@/models/index.js';
import { sendMail, adminRecipients, esc } from '@/lib/mail.js';
import { getSiteSettings } from '@/lib/site.js';
import { env } from '@/lib/env.js';
import { tenderState } from '@/lib/tenders.js';
import { unsubUrl } from '@/lib/tenderMail.js';
import { fmtDateTime } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';

// Call this every hour or so from the server's cron (see README → Tenders):
//   curl -fsS -H "x-cron-key: $CRON_SECRET" https://your-site/api/cron/tenders
// 1) emails subscribers once for each newly published open tender; 2) emails the admin once when a tender closes within 3 days.
export const GET = route(async ({ req }) => {
  if (!env.CRON_SECRET) throw new HttpError(404, 'Not found.');
  if (req.headers.get('x-cron-key') !== env.CRON_SECRET) throw new HttpError(403, 'Forbidden.');
  const settings = await getSiteSettings();
  const name = settings.general.schoolName || 'School';
  const now = new Date();
  let alerts = 0, reminders = 0;

  const fresh = await Tender.find({ published: true, alertSentAt: null, outcome: '', publishDate: { $lte: now }, closingDate: { $gte: now } }).limit(20).lean();
  if (fresh.length) {
    const subs = await TenderSubscriber.find().lean();
    for (const t of fresh) {
      if (tenderState(t) !== 'open') continue;
      for (const s of subs) {
        await sendMail({
          to: s.email, subject: `New tender: ${t.tenderNo ? t.tenderNo + ' – ' : ''}${t.title}`,
          html: `<p>${esc(name)} has published a new tender.</p><p><b>${esc(t.tenderNo || '')} ${esc(t.title)}</b><br>Closing: ${esc(fmtDateTime(t.closingDate))}</p><p><a href="${env.SITE_URL}/tenders/${t.slug}">View the tender and documents</a></p><p style="font-size:12px;color:#666">You get this because you subscribed to tender alerts. <a href="${unsubUrl(s.email)}">Unsubscribe</a></p>`,
          text: `${name} has published a new tender: ${t.tenderNo || ''} ${t.title}\nClosing: ${fmtDateTime(t.closingDate)}\n${env.SITE_URL}/tenders/${t.slug}\n\nUnsubscribe: ${unsubUrl(s.email)}`,
        });
        alerts++;
      }
      await Tender.updateOne({ _id: t._id }, { $set: { alertSentAt: now } });
    }
  }

  const soon = await Tender.find({ published: true, reminderSentAt: null, outcome: '', closingDate: { $gte: now, $lte: new Date(now.getTime() + 3 * 86400000) } }).limit(20).lean();
  for (const t of soon) {
    await sendMail({
      to: adminRecipients(settings), subject: `Tender closing soon: ${t.tenderNo || t.title}`,
      html: `<p>The tender <b>${esc(t.tenderNo || '')} ${esc(t.title)}</b> closes on <b>${esc(fmtDateTime(t.closingDate))}</b>.</p><p>Remember to record the result (Awarded or Cancelled) from Admin → Tenders → “Record result” after the opening.</p>`,
      text: `Tender ${t.tenderNo || ''} ${t.title} closes on ${fmtDateTime(t.closingDate)}.`,
    });
    await Tender.updateOne({ _id: t._id }, { $set: { reminderSentAt: now } });
    reminders++;
  }
  return { ok: true, alerts, reminders };
});
