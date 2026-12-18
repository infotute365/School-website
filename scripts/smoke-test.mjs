// DB-free logic tests:  npm test
import assert from 'node:assert/strict';
process.env.ENCRYPTION_KEY ||= 'test-key-test-key-test-key-1234';
const { sanitizeFields, cleanRich, sanitizeSections, ValidationError } = await import('../src/lib/validate.js');
const { toCsv } = await import('../src/lib/text.js');
const { makeCaptcha, verifyCaptcha, rateLimit } = await import('../src/lib/ratelimit.js');
const { can, DEFAULT_ROLES } = await import('../src/lib/permissions.js');
const { encrypt, decrypt } = await import('../src/lib/crypto.js');
const { videoEmbed, slugify, isSafeUrl } = await import('../src/lib/utils.js');
const { newSection, SECTION_TYPES } = await import('../src/lib/sections.js');
let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('✔', name); } catch (e) { console.error('✘', name, '\n ', e.message); process.exitCode = 1; } };

t('rich text strips scripts, handlers and javascript: links', () => {
  const out = cleanRich('<p onclick="x()">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">l</a><img src=x onerror=alert(1)>');
  assert.ok(!/script|onclick|onerror|javascript:/i.test(out), out);
});
t('rich text keeps basic formatting', () => assert.match(cleanRich('<p style="text-align:center"><strong>B</strong></p>'), /<strong>B<\/strong>/));
t('required field errors are reported with paths', () => {
  const r = sanitizeFields([{ name: 'title', type: 'text', required: true, label: 'Title' }], {});
  assert.ok(JSON.stringify(r).includes('title'));
});
t('unsafe URLs rejected', () => { assert.equal(isSafeUrl('javascript:alert(1)'), false); assert.equal(isSafeUrl('https://example.com'), true); });
t('sections: every type validates with defaults; unknown types are rejected', () => {
  const all = Object.keys(SECTION_TYPES).map((k) => newSection(k));
  assert.equal(sanitizeSections(all).length, all.length);
  assert.throws(() => sanitizeSections([{ id: 'x', type: 'evil', content: {} }]), ValidationError);
});
t('CSV escapes quotes and neutralises formulas', () => {
  const c = toCsv([{ a: '=1+1', b: 'say "hi", ok' }], [{ label: 'A', key: 'a' }, { label: 'B', key: 'b' }]);
  assert.ok(c.includes("'=1+1") && c.includes('"say ""hi"", ok"'));
});
t('captcha: correct answer once, wrong answer fails', () => {
  const c = makeCaptcha(); const [a, b] = c.question.match(/\d+/g).map(Number);
  assert.equal(verifyCaptcha(c.token, String(a + b + 1)), false);
  assert.equal(verifyCaptcha(c.token, String(a + b)), true);
  assert.equal(verifyCaptcha(c.token, String(a + b)), false, 'replay must fail');
});
t('rate limiter blocks after the limit', () => {
  const o = { limit: 3, windowMs: 1000 }; const r = [1, 2, 3, 4].map(() => rateLimit('rl-test', o).ok);
  assert.deepEqual(r, [true, true, true, false]);
});
t('encryption round-trips and is non-deterministic', () => {
  const e1 = encrypt('token-123'); assert.equal(decrypt(e1), 'token-123'); assert.notEqual(e1, encrypt('token-123'));
});
t('permissions: editor cannot publish; admin can approve; only super admin has users', () => {
  const u = (r) => ({ permissions: DEFAULT_ROLES[r].permissions });
  assert.equal(can(u('content_editor'), 'publish'), false);
  assert.equal(can(u('admin'), 'approve'), true);
  assert.equal(can(u('admin'), 'users'), false);
  assert.equal(can(u('super_admin'), 'users'), true);
  assert.equal(can(u('admission_manager'), 'enquiries'), true);
  assert.equal(can(u('admission_manager'), 'notices'), false);
});
t('video embeds', () => { assert.match(videoEmbed('https://youtu.be/abc123XYZ_-'), /youtube/); assert.equal(videoEmbed('https://example.com/x'), null); });
t('slugify', () => assert.equal(slugify('Annual Day 2026!'), 'annual-day-2026'));
console.log(`\n${n} checks passed`);
