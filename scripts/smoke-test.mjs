// DB-free logic tests:  npm test
import assert from 'node:assert/strict';
process.env.ENCRYPTION_KEY ||= 'test-key-test-key-test-key-1234';
const { ADMISSION_FIELDS, CONTACT_FIELDS } = await import('../src/lib/forms.js');
const validateMod = await import('../src/lib/validate.js');
const { sanitizeFields, cleanRich, sanitizeSections, ValidationError } = validateMod;
const validateOrThrowForms = (b) => validateMod.validateOrThrow(ADMISSION_FIELDS, b);
const { toCsv } = await import('../src/lib/text.js');
const { makeCaptcha, verifyCaptcha, rateLimit } = await import('../src/lib/ratelimit.js');
const { can, DEFAULT_ROLES } = await import('../src/lib/permissions.js');
const { encrypt, decrypt } = await import('../src/lib/crypto.js');
const { videoEmbed, slugify, isSafeUrl } = await import('../src/lib/utils.js');
const { newSection, SECTION_TYPES } = await import('../src/lib/sections.js');
const M = await import('../src/models/index.js');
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
t('admission form: valid data passes, normalises phone and fits the model', () => {
  const good = { studentName: 'Aarav Sharma', dob: '2018-05-04', gender: 'Male', applyingClass: 'Class 1', address: '12 Road, Guwahati 781001', fatherName: 'R Sharma', motherName: 'S Sharma', phone: '+91 98765 43210', email: 'a@b.co', declaration: true };
  const d = validateOrThrowForms(good);
  assert.equal(d.phone, '9876543210');
  assert.equal(new M.AdmissionEnquiry({ ...d, ref: 'ADM-2026-00001' }).validateSync(), undefined);
  for (const [k, v] of [['phone', '12345'], ['phone', '5876543210'], ['declaration', false], ['fatherName', ''], ['motherName', ''], ['address', '']]) {
    assert.throws(() => validateOrThrowForms({ ...good, [k]: v }), ValidationError, `${k}=${v}`);
  }
});
t('contact form data fits the model', () => {
  const { validateOrThrow } = validateMod;
  const c = validateOrThrow(CONTACT_FIELDS, { name: 'A', email: 'a@b.co', message: 'hello' });
  assert.equal(new M.ContactEnquiry({ ...c }).validateSync(), undefined);
});
t('theme: scales, css and validation', async () => {
  const th = await import('../src/lib/theme.js');
  const { SETTINGS_GROUPS } = await import('../src/lib/settingsForms.js');
  assert.equal(th.themeCss({}), '', 'default theme emits no overrides');
  const sc = th.scale('#4a1d6b', 'primary');
  assert.equal(sc[800], '#4a1d6b');
  assert.equal(Object.keys(sc).length, 11);
  const css = th.themeCss({ preset: 'plum-teal', radius: 'sharp', headingFont: 'verdana' });
  assert.match(css, /--c-navy-800:74 29 107/);
  assert.match(css, /--r-2xl:4px/);
  assert.ok(!/[<>]/.test(css));
  assert.equal(th.resolveTheme({ preset: 'custom', primary: 'red;}</style>' }).primary, th.DEFAULT_PRIMARY);
  const clean = validateMod.validateOrThrow(SETTINGS_GROUPS.theme.fields, { preset: 'custom', primary: '#112233', accent: '#abcdef', headingFont: 'georgia', bodyFont: 'system', radius: 'round' });
  assert.equal(clean.primary, '#112233');
  assert.throws(() => validateMod.validateOrThrow(SETTINGS_GROUPS.theme.fields, { preset: 'x', primary: '#112233', accent: '#abcdef', headingFont: 'georgia', bodyFont: 'system', radius: 'round' }), ValidationError);
});
t('layout blocks: container, tables, raw html and awards', async () => {
  const { sanitizeSections } = validateMod;
  const { newSection } = await import('../src/lib/sections.js');
  const sec = newSection('container');
  sec.content.rows[0].col1.push({ kind: 'html', html: '<p onclick="x()" style="color:red;position:fixed">Hi</p><script>alert(1)</script><iframe src="https://evil.example/x"></iframe><iframe src="https://www.youtube.com/embed/abc"></iframe>' });
  sec.content.rows[0].col2.push({ kind: 'table', tableStyle: 'grid', zebra: true, table: { headers: [{ label: 'A', align: 'weird', type: 'currency' }, { label: 'B' }], rows: [['1', '2', 'extra'], ['3']] } });
  const [out] = sanitizeSections([sec]);
  const html = out.content.rows[0].col1.find((b) => b.kind === 'html').html;
  assert.ok(!/script|onclick|position|evil\.example/.test(html), html);
  assert.match(html, /color:red/);
  assert.match(html, /youtube\.com/);
  const tb = out.content.rows[0].col2.find((b) => b.kind === 'table').table;
  assert.deepEqual(tb.rows, [['1', '2'], ['3', '']]);
  assert.equal(tb.headers[0].align, 'left');
  assert.equal(tb.headers[1].type, 'text');
  const bad = structuredClone(sec); bad.content.rows[0].layout = 'zzz';
  assert.throws(() => sanitizeSections([bad]), ValidationError);
  const { RESOURCES } = await import('../src/lib/resources.js');
  const a = validateMod.validateOrThrow(RESOURCES.awards.fields, { title: 'Test', category: 'sports', level: 'state', rank: 'gold', year: 2026 });
  assert.equal(new M.Award({ ...a }).validateSync(), undefined);
  assert.throws(() => validateMod.validateOrThrow(RESOURCES.awards.fields, { title: 'T', category: 'nope', level: 'state', year: 2026 }), ValidationError);
});
t('header options: defaults, validation', async () => {
  const th = await import('../src/lib/theme.js');
  const { SETTINGS_GROUPS } = await import('../src/lib/settingsForms.js');
  const d = th.resolveHeader({});
  assert.deepEqual([d.style, d.sticky, d.topBar, d.cta, d.ctaText], ['classic', true, true, true, 'Apply Now']);
  assert.equal(th.resolveHeader({ headerStyle: 'nope' }).style, 'classic');
  assert.equal(th.resolveHeader({ headerSticky: false }).sticky, false);
  const ok = validateMod.validateOrThrow(SETTINGS_GROUPS.theme.fields, { ...th.THEME_DEFAULTS, headerStyle: 'centered', headerCtaLink: '/admission-enquiry' });
  assert.equal(ok.headerStyle, 'centered');
  assert.throws(() => validateMod.validateOrThrow(SETTINGS_GROUPS.theme.fields, { ...th.THEME_DEFAULTS, headerStyle: 'zzz' }), ValidationError);
});
t('hero designs: theme default, section override, banner fields', async () => {
  const { SECTION_TYPES, newSection } = await import('../src/lib/sections.js');
  const { RESOURCES } = await import('../src/lib/resources.js');
  const { SETTINGS_GROUPS } = await import('../src/lib/settingsForms.js');
  const th = await import('../src/lib/theme.js');
  const hero = newSection('hero');
  hero.content.design = 'tabs';
  assert.equal(validateMod.sanitizeSections([hero])[0].content.design, 'tabs');
  hero.content.design = 'bogus';
  assert.throws(() => validateMod.sanitizeSections([hero]), ValidationError);
  const b = validateMod.validateOrThrow(RESOURCES.banners.fields, { image: '/demo/banner-1.svg', tag: 'Tag', body: 'Para', button2Text: 'Two', button2Link: '/gallery', active: true });
  assert.equal(b.tag, 'Tag');
  const ok = validateMod.validateOrThrow(SETTINGS_GROUPS.theme.fields, { ...th.THEME_DEFAULTS, heroStyle: 'split' });
  assert.equal(ok.heroStyle, 'split');
  assert.throws(() => validateMod.validateOrThrow(SETTINGS_GROUPS.theme.fields, { ...th.THEME_DEFAULTS, heroStyle: 'zzz' }), ValidationError);
});

t('image focus travels in the URL: split/with/validate/thumb', async () => {
  const f = await import('../src/lib/imageFocus.js');
  const { thumbOf } = await import('../src/lib/utils.js');
  assert.deepEqual(f.splitFocus('/api/files/a/b.webp#f=30,35,135'), { src: '/api/files/a/b.webp', focus: { x: 30, y: 35, zoom: 135, frame: '', force: false } });
  assert.deepEqual(f.splitFocus('/api/files/a/b.webp'), { src: '/api/files/a/b.webp', focus: null });
  assert.equal(f.withFocus('/api/files/a/b.webp#f=1,2,150', { x: 50, y: 50, zoom: 100 }), '/api/files/a/b.webp');
  assert.equal(f.withFocus('/api/files/a/b.webp', { x: 20, y: 999, zoom: 500 }), '/api/files/a/b.webp#f=20,100,200');
  assert.equal(thumbOf('/api/files/a/b.webp#f=30,35,135'), '/api/files/a/b-t.webp#f=30,35,135');
  assert.equal(thumbOf('/api/files/a/b.webp'), '/api/files/a/b-t.webp');
  assert.deepEqual(f.splitFocus('/a/b.webp#f=30,35,135,portrait,all').focus, { x: 30, y: 35, zoom: 135, frame: 'portrait', force: true });
  assert.equal(f.withFocus('/a/b.webp', { x: 50, y: 50, zoom: 100, frame: 'c4x5' }), '/a/b.webp#f=50,50,100,c4x5');
  assert.equal(f.withFocus('/a/b.webp', { x: 50, y: 50, zoom: 100, frame: 'bogus' }), '/a/b.webp');
  assert.equal(f.cleanFrame('c99x1'), ''); assert.deepEqual(f.frameInfo('round'), { ratio: '1 / 1', round: true }); assert.equal(f.frameInfo('auto'), null);
  const { RESOURCES } = await import('../src/lib/resources.js');
  assert.equal(validateMod.validateOrThrow(RESOURCES.teachers.fields, { name: 'T', photo: '/api/files/a/b.webp#f=30,35,120,round,all', published: true }).photo, '/api/files/a/b.webp#f=30,35,120,round,all');
  const ok = validateMod.validateOrThrow(RESOURCES.teachers.fields, { name: 'T', photo: '/api/files/a/b.webp#f=30,35,999', published: true });
  assert.equal(ok.photo, '/api/files/a/b.webp#f=30,35,200');
  assert.throws(() => validateMod.validateOrThrow(RESOURCES.teachers.fields, { name: 'T', photo: '/api/files/a/b.webp#f=zz', published: true }), ValidationError);
  const g = validateMod.validateOrThrow(RESOURCES.events.fields, { title: 'E', date: '2026-04-05', category: 'Sports Day', photos: ['/api/files/a/b.webp#f=10,10,120', '/api/files/c.webp'], published: true });
  assert.deepEqual(g.photos, ['/api/files/a/b.webp#f=10,10,120', '/api/files/c.webp']);
});

t('date-time picker values are school time (IST)', async () => {
  const u = await import('../src/lib/utils.js');
  assert.equal(u.parseSchoolDateTime('2026-12-28T15:00').toISOString(), '2026-12-28T09:30:00.000Z');
  assert.equal(u.toInputDateTime('2026-12-28T09:30:00.000Z'), '2026-12-28T15:00');
  assert.equal(u.parseSchoolDateTime('2026-12-28T09:30:00.000Z').toISOString(), '2026-12-28T09:30:00.000Z');
  assert.equal(u.toInputDateTime(u.parseSchoolDateTime('2027-01-02T23:45')), '2027-01-02T23:45');
});

t('tenders: derived status, validation, model fit, office uploads, unsubscribe token', async () => {
  const T = await import('../src/lib/tenders.js');
  const { RESOURCES } = await import('../src/lib/resources.js');
  const day = 86400000, now = new Date();
  const mk = (o) => ({ publishDate: new Date(+now - 2 * day), closingDate: new Date(+now + 5 * day), outcome: '', ...o });
  assert.equal(T.tenderState(mk({})), 'open');
  assert.equal(T.tenderState(mk({ publishDate: new Date(+now + day) })), 'upcoming');
  assert.equal(T.tenderState(mk({ closingDate: new Date(+now - day) })), 'closed');
  assert.equal(T.tenderState(mk({ closingDate: new Date(+now - day), outcome: 'awarded' })), 'awarded');
  assert.equal(T.tenderState(mk({ outcome: 'cancelled' })), 'cancelled');
  assert.equal(T.daysLeft(mk({ closingDate: new Date(+now + 2.2 * day) })), 3);
  assert.equal(T.closingSoon(mk({ closingDate: new Date(+now + 2 * day) })), true);
  assert.equal(T.closingSoon(mk({})), false);
  assert.equal(T.checkTenderResult({ outcome: 'awarded' }).length, 1);
  assert.equal(T.checkTenderResult({ outcome: 'awarded', awardee: 'ABC' }).length, 0);
  assert.equal(T.checkTenderResult({ outcome: 'cancelled' })[0].path, 'cancelReason');
  assert.ok(RESOURCES.tenders.fields.filter((f) => f.hidden).length === 6, 'result fields are hidden on the create form');
  const ok = validateMod.validateOrThrow(RESOURCES.tenders.fields, { tenderNo: 'X/1', title: 'Uniforms', category: 'Supplies', publishDate: '2026-12-01', closingDate: '2026-12-20T15:00', documents: [{ title: 'NIT', file: '/api/files/2026/12/a.pdf' }], corrigenda: [{ date: '2026-12-10', text: 'Extended' }], outcome: '', published: true });
  assert.equal(ok.documents.length, 1);
  assert.throws(() => validateMod.validateOrThrow(RESOURCES.tenders.fields, { title: 'No closing', category: 'Supplies', publishDate: '2026-12-01', published: true }), ValidationError);
  assert.equal(new M.Tender({ ...ok, closingDate: new Date(ok.closingDate) }).validateSync(), undefined);
  const { TENDER_QUERY_FIELDS } = await import('../src/lib/forms.js');
  const q = validateMod.validateOrThrow(TENDER_QUERY_FIELDS, { type: 'eoi', firm: 'ABC Traders', name: 'Ravi', phone: '9876543210', email: 'r@abc.in', message: 'We intend to bid.' });
  assert.equal(q.type, 'eoi');
  assert.equal(new M.TenderQuery({ ...q, tenderNo: 'X/1' }).validateSync(), undefined);
  const tm = await import('../src/lib/tenderMail.js');
  assert.equal(tm.unsubToken('A@b.com'), tm.unsubToken('a@b.com'));
  assert.notEqual(tm.unsubToken('a@b.com'), tm.unsubToken('c@b.com'));
});

t('hero look + frame + banner focus: defaults, overrides, validation', async () => {
  const th = await import('../src/lib/theme.js');
  const { newSection } = await import('../src/lib/sections.js');
  const { SETTINGS_GROUPS } = await import('../src/lib/settingsForms.js');
  const { RESOURCES } = await import('../src/lib/resources.js');
  assert.deepEqual(th.resolveHeroLook({}, {}), { look: 'clear', frame: 'standard' });
  assert.deepEqual(th.resolveHeroLook({}, { heroLook: 'classic', heroFrame: 'tall' }), { look: 'classic', frame: 'tall' });
  assert.deepEqual(th.resolveHeroLook({ frame: 'wide' }, { heroFrame: 'tall' }), { look: 'clear', frame: 'wide' });
  const hero = newSection('hero'); hero.content.frame = 'wide'; hero.content.look = 'classic';
  assert.equal(validateMod.sanitizeSections([hero])[0].content.frame, 'wide');
  hero.content.frame = 'zzz';
  assert.throws(() => validateMod.sanitizeSections([hero]), ValidationError);
  assert.throws(() => validateMod.validateOrThrow(SETTINGS_GROUPS.theme.fields, { ...th.THEME_DEFAULTS, heroFrame: 'zzz' }), ValidationError);
  assert.deepEqual(th.parseFocus('30,35,135'), { x: 30, y: 35, zoom: 135 });
  assert.deepEqual(th.parseFocus('garbage'), { x: 50, y: 50, zoom: 100 });
  assert.equal(validateMod.validateOrThrow(RESOURCES.banners.fields, { image: '/demo/banner-1.svg#f=30,35,150', active: true }).image, '/demo/banner-1.svg#f=30,35,150');
});

// ---- session filter, table cell links, Excel calendar import
{
  const ss = await import('../src/lib/session.js');
  const ci = await import('../src/lib/calendarImport.js');
  t('academic session range: April start, other start months, filter off', () => {
    const a = ss.sessionOf({ academicYear: '2026-27', sessionStartMonth: '4' });
    assert.equal(a.label, '2026-27');
    assert.equal(a.start.toISOString(), '2026-04-01T00:00:00.000Z');
    assert.equal(a.end.toISOString(), '2027-03-31T23:59:59.999Z');
    assert.ok(a.variants.includes('2026-2027') && a.variants.includes('2026-27'));
    const j = ss.sessionOf({ academicYear: '2026', sessionStartMonth: '1' });
    assert.equal(j.end.toISOString(), '2026-12-31T23:59:59.999Z');
    assert.equal(ss.sessionOf({ academicYear: '', sessionStartMonth: '4' }), null);
    assert.equal(ss.sessionOf({ academicYear: '2026-27', sessionFilter: false }), null);
    assert.deepEqual(ss.inSession(null, 'date'), {});
  });
  t('table cell hyperlinks: safe links kept, unsafe dropped', () => {
    const r = sanitizeFields([{ name: 'table', type: 'table' }], { table: { headers: [{ label: 'A' }], rows: [[{ t: 'Go', u: '/fee-structure', n: true }], [{ t: 'Bad', u: 'javascript:alert(1)' }], [{ t: 'Proto', u: '//evil.example' }], [{ t: 'File', u: '/api/files/docs/a.pdf' }], ['plain']] } });
    const rows = (r.values || r.out || r.data || r).table.rows;
    assert.deepEqual(rows[0][0], { t: 'Go', u: '/fee-structure', n: true });
    assert.equal(rows[1][0], 'Bad');
    assert.equal(rows[2][0], 'Proto');
    assert.equal(rows[3][0].u, '/api/files/docs/a.pdf');
    assert.equal(rows[4][0], 'plain');
  });
  t('excel dates: text, serials and real dates', () => {
    const iso = (v) => ci.parseDate(v)?.toISOString().slice(0, 10);
    assert.equal(iso('15/04/2026'), '2026-04-15');
    assert.equal(iso('15-Apr-2026'), '2026-04-15');
    assert.equal(iso('2026-04-15'), '2026-04-15');
    assert.equal(iso('April 15, 2026'), '2026-04-15');
    assert.equal(iso('1st May 2026'.replace(/^(\d+)\w+ (\w+) /, '$1 $2 ')), '2026-05-01');
    assert.equal(iso(46127), '2026-04-15');
    assert.equal(iso(new Date(Date.UTC(2026, 3, 15))), '2026-04-15');
    assert.equal(iso('32/13/2026'), undefined);
    assert.equal(iso('garbage'), undefined);
  });
  t('excel types are matched or guessed', () => {
    assert.equal(ci.guessType('Holiday').type, 'holiday');
    assert.equal(ci.guessType('Examination').type, 'exam');
    assert.equal(ci.guessType('', 'Half-yearly examinations').type, 'exam');
    assert.equal(ci.guessType('', 'Winter vacation').type, 'holiday');
    assert.equal(ci.guessType('', 'Sports meet').type, 'activity');
  });
  const buf = await ci.templateBuffer();
  const parsed = await ci.parseWorkbook(buf);
  t('excel template round-trips through the parser', () => {
    assert.equal(parsed.length, 4);
    assert.equal(parsed[2].title, 'Half-yearly examinations');
    assert.equal(ci.parseDate(parsed[2].start).toISOString().slice(0, 10), '2026-10-05');
    assert.equal(ci.parseDate(parsed[2].end).toISOString().slice(0, 10), '2026-10-14');
    assert.equal(parsed[3].type, 'ptm');
  });
}

// ---- alumni + student council
{
  const { RESOURCES } = await import('../src/lib/resources.js');
  const { ALUMNI_FIELDS } = await import('../src/lib/forms.js');
  t('alumni form: valid data passes and fits the model; unsafe social links are rejected', () => {
    const ok = validateMod.validateOrThrow(ALUMNI_FIELDS, { name: 'Rohan Das', batch: String(new Date().getFullYear() - 3), email: 'r@example.com', linkedin: 'https://www.linkedin.com/in/rohan', declaration: true });
    const { declaration, ...rest } = ok;
    assert.equal(new M.Alumnus({ ...rest, batch: parseInt(rest.batch, 10), source: 'form', published: false }).validateSync(), undefined);
    for (const bad of ['javascript:alert(1)', '/internal', 'mailto:a@b.c', 'ftp://x.y']) assert.throws(() => validateMod.validateOrThrow(ALUMNI_FIELDS, { name: 'A', batch: '2015', email: 'r@example.com', linkedin: bad, declaration: true }), ValidationError);
    assert.throws(() => validateMod.validateOrThrow(ALUMNI_FIELDS, { name: 'A', batch: '2015', email: 'r@example.com' }), ValidationError); // declaration required
  });
  t('alumni and council admin resources validate and fit their models', async () => {
    const a = validateMod.validateOrThrow(RESOURCES.alumni.fields, { name: 'Meera', batch: 2015, instagram: 'https://instagram.com/m', published: true });
    assert.equal(new M.Alumnus(a).validateSync(), undefined);
    const r = validateMod.validateOrThrow(RESOURCES.alumni.fields, { name: 'Meera', batch: 2015, role: 'Secretary', term: '2026–28', achievements: 'One\nTwo', story: '<p>Hi</p>', published: true });
    assert.equal(r.role, 'Secretary');
    assert.equal(new M.Alumnus(r).validateSync(), undefined);
    const ar = await import('../src/lib/alumniRoles.js');
    assert.deepEqual(ar.parseRoles(undefined).slice(0, 3), ['President', 'Vice President', 'Secretary']);
    assert.deepEqual(ar.parseRoles('Chair\n chair \nTreasurer\n'), ['Chair', 'Treasurer']);
    assert.equal(ar.roleTone('Vice President'), 'gold'); assert.equal(ar.roleTone('Joint Secretary'), 'navy'); assert.equal(ar.roleTone('Associate'), 'purple'); assert.equal(ar.roleTone('Member'), 'green');
    assert.equal(ar.roleRank('treasurer', ar.parseRoles()), 4); assert.equal(ar.roleRank('', ar.parseRoles()), 999);
    assert.throws(() => validateMod.validateOrThrow(RESOURCES.alumni.fields, { name: 'X', batch: 2015, website: 'javascript:1' }), ValidationError);
    const c = validateMod.validateOrThrow(RESOURCES.council.fields, { session: '2026-27', category: 'seniors', post: 'Head Boy', name: 'Ishaan Tuwani', className: 'XII C', featured: true, published: true });
    assert.equal(new M.CouncilMember(c).validateSync(), undefined);
    assert.throws(() => validateMod.validateOrThrow(RESOURCES.council.fields, { session: '2026-27', category: 'nope', post: 'x', name: 'y' }), ValidationError);
    assert.ok(DEFAULT_ROLES.content_editor.permissions.includes('alumni') && DEFAULT_ROLES.content_editor.permissions.includes('council'));
  });
}
console.log(`\n${n} checks passed`);

// ---- Careers
{
  const C = await import('../src/lib/careers.js');
  const now = new Date('2026-12-28T10:00:00Z');
  assert.equal(C.vacancyState({ publishDate: '2026-12-01', closingDate: '2026-12-30' }, now), 'open');
  assert.equal(C.vacancyState({ publishDate: '2026-12-01', closingDate: '2026-12-20' }, now), 'closed');
  assert.equal(C.vacancyState({ publishDate: '2027-01-01', closingDate: '2027-02-01' }, now), 'upcoming');
  assert.ok(C.vacancyClosingSoon({ publishDate: '2026-12-01', closingDate: '2026-12-30' }, now));
  assert.ok(C.statusMessage('selected', 'PGT Maths').includes('PGT Maths'));
  const { RESOURCES } = await import('../src/lib/resources.js');
  assert.ok(RESOURCES.vacancies && RESOURCES.vacancies.fields.some((f) => f.name === 'closingDate' && f.type === 'datetime'));
  const F = await import('../src/lib/forms.js');
  const { validateOrThrow } = await import('../src/lib/validate.js');
  const ok = validateOrThrow(F.JOB_APPLY_FIELDS.filter((f) => f.type !== 'file'), { name: 'A B', phone: '9876543210', email: 'a@b.com', qualification: 'B.Ed' });
  assert.equal(ok.email, 'a@b.com');
  assert.throws(() => validateOrThrow(F.JOB_APPLY_FIELDS.filter((f) => f.type !== 'file'), { name: 'A' }));
  console.log('ok  careers: state, resource, application form');
}

// ---- Tracking numbers
{
  const T = await import('../src/lib/track.js');
  const c = T.newTrackCode('JOB');
  assert.match(c, /^JOB-[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(T.parseTrack(c.toLowerCase().replace('-', ' ')).code, c);
  assert.equal(T.parseTrack('ADM-2026-00042'), null);
  assert.equal(T.parseTrack('XYZ-K7M3Q9XP'), null);
  assert.equal(T.parseTrack('ADM-K7M3Q9X0'), null); // 0 is not in the alphabet
  assert.equal(new Set(Array.from({ length: 200 }, () => T.newTrackCode('ADM'))).size, 200);
  assert.equal(T.publicStatus('JOB', 'rejected'), 'Not selected');
  assert.equal(T.trackSteps('ADM', 'under_process').filter((s) => s.done).length, 3);
  assert.ok(T.isTerminal('JOB', 'selected') && !T.isTerminal('MSG', 'replied'));
  assert.ok(T.statusEmailText('ADM', 'converted', 'Rohan').includes('confirmed'));
  console.log('ok  tracking numbers');
}

// ---- Home sections inside container columns
{
  const { dynamicNeeds, sanitizeSections, newSection } = await import('../src/lib/sections.js').then((m) => ({ ...m, sanitizeSections: undefined }));
  const { sanitizeSections: san } = await import('../src/lib/validate.js');
  const c = newSection('container');
  c.content.rows[0].col2 = [{ kind: 'section', sectionType: 'tenders', sectionTitle: 'Tenders', sectionLimit: 3, sectionLayout: 'compact', sectionHideMore: true }, { kind: 'section', sectionType: 'events' }];
  assert.deepEqual(dynamicNeeds([c]).sort(), ['events', 'tenders']);
  const out = san([c])[0].content.rows[0].col2;
  assert.equal(out[0].sectionType, 'tenders');
  assert.equal(out[0].sectionHideMore, true);
  assert.throws(() => { const bad = newSection('container'); bad.content.rows[0].col1 = [{ kind: 'section', sectionType: 'hero' }]; san([bad]); });
  console.log('ok  home sections inside containers');
}

// ---- Per-device display settings
{
  const S = await import('../src/lib/screens.js');
  const { STYLE_FIELDS, DEFAULT_STYLE, newSection } = await import('../src/lib/sections.js');
  const { sanitizeSections: san } = await import('../src/lib/validate.js');
  assert.deepEqual(S.hideClasses({ hideTablet: true, hideMobile: true }), ['sm:max-lg:hidden', 'max-sm:hidden']);
  assert.equal(S.paddingClasses('md', '', ''), null);
  assert.deepEqual(S.paddingClasses('md', '', 'sm'), ['py-6', 'sm:py-14', 'lg:py-20']);
  assert.equal(S.rowGrid({ layout: '3' }), null);
  assert.deepEqual(S.rowGrid({ layout: '3', colsMobile: '1', colsTablet: '2' }), ['grid-cols-1', 'sm:grid-cols-2 lg:grid-cols-3']);
  assert.equal(S.reverseClass({ reverseMobile: true }, 0, 2), 'max-sm:order-2');
  assert.equal(S.reverseClass({ reverseMobile: true }, 1, 2), 'max-sm:order-1');
  assert.ok(S.blockScreen({ hideMobile: true, btnFullMobile: true }).length === 2);
  assert.ok(S.heroFrameClasses({ frameMobile: 'tall' }, true).join(' ').includes('max-sm:!h-[500px]'));
  // style, row and block settings survive validation
  const c = newSection('container');
  c.style = { ...DEFAULT_STYLE, hideMobile: true, paddingYMobile: 'sm', alignMobile: 'center', scaleMobile: '90' };
  c.content.rows[0].colsMobile = '1'; c.content.rows[0].reverseMobile = true;
  c.content.rows[0].col1[0].hideTablet = true;
  const o = san([c])[0];
  assert.equal(o.style.hideMobile, true); assert.equal(o.style.paddingYMobile, 'sm'); assert.equal(o.style.scaleMobile, '90');
  assert.equal(o.content.rows[0].colsMobile, '1'); assert.equal(o.content.rows[0].reverseMobile, true);
  assert.equal(o.content.rows[0].col1[0].hideTablet, true);
  assert.equal(san([newSection('container')])[0].style.hideMobile, false);
  assert.throws(() => { const b = newSection('container'); b.style = { ...DEFAULT_STYLE, paddingYMobile: 'huge' }; san([b]); });
  console.log('ok  per-device display settings');
}
