// Server-only: emails tender subscribers when a result is published.
import { TenderSubscriber, Tender } from '@/models/index.js';
import { sendMail, esc } from './mail.js';
import { env } from './env.js';
import { unsubUrl } from './tenderMail.js';
import { getSiteSettings } from './site.js';

/** Email subscribers once when a result (awarded / cancelled) is published. Never throws. */
export async function notifyTenderResult(t) {
  try {
    if (!t?.published || !['awarded', 'cancelled'].includes(t.outcome)) return;
    const fresh = await Tender.findOneAndUpdate({ _id: t.id || t._id, resultAlertSentAt: null }, { $set: { resultAlertSentAt: new Date() } });
    if (!fresh) return;
    const name = (await getSiteSettings()).general.schoolName || 'School';
    const subs = await TenderSubscriber.find().lean();
    const what = t.outcome === 'awarded' ? `awarded${t.awardee ? ` to ${t.awardee}` : ''}` : `cancelled${t.cancelReason ? ` (${t.cancelReason})` : ''}`;
    for (const s of subs) {
      await sendMail({
        to: s.email, subject: `Tender result: ${t.tenderNo ? t.tenderNo + ' – ' : ''}${t.title}`,
        html: `<p>${esc(name)} has published the result of a tender.</p><p><b>${esc(t.tenderNo || '')} ${esc(t.title)}</b><br>Result: ${esc(what)}</p><p><a href="${env.SITE_URL}/tenders/${t.slug}">View the result</a></p><p style="font-size:12px;color:#666"><a href="${unsubUrl(s.email)}">Unsubscribe</a></p>`,
        text: `${name}: tender ${t.tenderNo || ''} ${t.title} was ${what}.\n${env.SITE_URL}/tenders/${t.slug}\n\nUnsubscribe: ${unsubUrl(s.email)}`,
      });
    }
  } catch (e) { console.error('[tenders] result mail failed', e.message); }
}
