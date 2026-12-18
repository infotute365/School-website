// Server-side Facebook Page feed via the official Graph API. The token never leaves the server.
import { FacebookSettings } from '../models/index.js';
import { decrypt } from './crypto.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
const FRESH_MS = 10 * 60 * 1000;

function classify(err) {
  const code = err?.code;
  if (code === 190) return ['token_expired', 'The access token has expired or was revoked. Generate a new Page access token.'];
  if (code === 10 || code === 200 || code === 3) return ['permission_error', 'The token lacks permission to read this Page’s posts (needs pages_read_engagement / Page Public Content Access).'];
  if (code === 4 || code === 17 || code === 32 || code === 613) return ['rate_limited', 'Facebook rate limit reached. Showing the last saved posts.'];
  if (code === 100) return ['bad_page', 'Facebook could not find that Page ID. Check the Page ID.'];
  return ['error', err?.message || 'Facebook returned an error.'];
}

export async function getFacebookFeed({ force = false } = {}) {
  const s = await FacebookSettings.findOne({ key: 'main' }).select('+accessTokenEnc').lean();
  if (!s || !s.enabled) return { enabled: false, posts: [], status: 'disabled' };
  const base = { enabled: true, pageUrl: s.pageUrl || '' };
  const token = s.accessTokenEnc ? decrypt(s.accessTokenEnc) : null;
  if (!s.pageId || !token) return { ...base, posts: [], status: 'not_configured' };

  const fresh = s.lastFetchedAt && Date.now() - new Date(s.lastFetchedAt).getTime() < FRESH_MS && s.lastStatus === 'ok';
  if (fresh && !force) return { ...base, posts: s.cache || [], status: 'ok' };

  const limit = Math.min(12, Math.max(1, s.postLimit || 6));
  const url = `${GRAPH}/${encodeURIComponent(s.pageId)}/posts?fields=id,message,full_picture,created_time,permalink_url&limit=${limit}&access_token=${encodeURIComponent(token)}`;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(timer);
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) {
      const [status, message] = classify(j.error);
      await FacebookSettings.updateOne({ key: 'main' }, { $set: { lastStatus: status, lastError: message, lastFetchedAt: new Date() } });
      return { ...base, posts: s.cache || [], status, stale: true, message };
    }
    const posts = (j.data || []).map((p) => ({
      id: p.id, text: (p.message || '').slice(0, 600), image: p.full_picture || '', date: p.created_time, url: p.permalink_url || '',
    }));
    await FacebookSettings.updateOne({ key: 'main' }, { $set: { cache: posts, lastStatus: 'ok', lastError: '', lastFetchedAt: new Date() } });
    return { ...base, posts, status: 'ok' };
  } catch (e) {
    const message = e?.name === 'AbortError' ? 'Facebook did not respond in time.' : 'Could not reach Facebook.';
    await FacebookSettings.updateOne({ key: 'main' }, { $set: { lastStatus: 'unreachable', lastError: message } });
    return { ...base, posts: s.cache || [], status: 'unreachable', stale: true, message };
  }
}
