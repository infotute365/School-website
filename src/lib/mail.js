import nodemailer from 'nodemailer';
import { env } from './env.js';

let transport;
function getTransport() {
  if (!env.SMTP.host) return null;
  transport ||= nodemailer.createTransport({
    host: env.SMTP.host,
    port: env.SMTP.port,
    secure: env.SMTP.port === 465,
    auth: env.SMTP.user ? { user: env.SMTP.user, pass: env.SMTP.pass } : undefined,
  });
  return transport;
}

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Never throws: a failed notification must not fail the visitor's form submission.
export async function sendMail({ to, subject, html, text, replyTo }) {
  const t = getTransport();
  if (!to || (Array.isArray(to) && !to.length)) return false;
  if (!t) {
    console.log(`[mail:not-configured] to=${[].concat(to).join(',')} subject="${subject}"\n${text || ''}`);
    return false;
  }
  try {
    await t.sendMail({ from: env.SMTP.from, to, subject, html, text, replyTo });
    return true;
  } catch (e) {
    console.error('[mail] failed:', e.message);
    return false;
  }
}

export function adminRecipients(settings) {
  const list = (env.ADMIN_NOTIFY_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!list.length && settings?.contact?.email) list.push(settings.contact.email);
  return list;
}
