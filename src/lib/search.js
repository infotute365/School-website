import { Notice, Event, News, Teacher, MandatoryDocument, Page, GalleryAlbum, Award, Tender, Vacancy } from '../models/index.js';
import { escapeRegex } from './text.js';
import { excerpt } from './utils.js';

export async function searchSite(q) {
  q = String(q || '').trim().slice(0, 80);
  if (q.length < 2) return [];
  const re = { $regex: escapeRegex(q), $options: 'i' };
  const pub = { published: true };
  const L = 8;
  const [notices, events, news, teachers, docs, pages, albums, awards, vacancies, tenders] = await Promise.all([
    Notice.find({ ...pub, $or: [{ title: re }, { description: re }, { category: re }] }).select('title slug publishDate description').sort({ publishDate: -1 }).limit(L).lean(),
    Event.find({ ...pub, $or: [{ title: re }, { description: re }, { location: re }] }).select('title slug date description').sort({ date: -1 }).limit(L).lean(),
    News.find({ ...pub, $or: [{ title: re }, { summary: re }, { content: re }] }).select('title slug date summary').sort({ date: -1 }).limit(L).lean(),
    Teacher.find({ ...pub, $or: [{ name: re }, { subject: re }, { department: re }, { designation: re }] }).select('name slug designation subject').limit(L).lean(),
    MandatoryDocument.find({ ...pub, $or: [{ title: re }, { category: re }, { description: re }] }).select('title category').limit(L).lean(),
    Page.find({ published: true, title: re }).select('title slug').limit(L).lean(),
    GalleryAlbum.find({ ...pub, $or: [{ title: re }, { description: re }] }).select('title slug description').limit(L).lean(),
    Award.find({ ...pub, $or: [{ title: re }, { awardee: re }, { awardedBy: re }] }).select('title slug year awardee').sort({ year: -1 }).limit(L).lean(),
    Vacancy.find({ ...pub, $or: [{ title: re }, { department: re }, { description: re }] }).select('title slug publishDate description department').sort({ publishDate: -1 }).limit(L).lean(),
    Tender.find({ ...pub, $or: [{ title: re }, { tenderNo: re }, { description: re }] }).select('title slug tenderNo publishDate description').sort({ publishDate: -1 }).limit(L).lean(),
  ]);
  return [
    ...pages.map((p) => ({ type: 'Page', title: p.title, url: p.slug === 'home' ? '/' : `/${p.slug}` })),
    ...notices.map((n) => ({ type: 'Notice', title: n.title, url: `/notices/${n.slug}`, date: n.publishDate, snippet: excerpt(n.description, 140) })),
    ...vacancies.map((v) => ({ type: 'Vacancy', title: v.title, url: `/careers/${v.slug}`, date: v.publishDate, snippet: [v.department, excerpt(v.description, 120)].filter(Boolean).join(' · ') })),
    ...tenders.map((t) => ({ type: 'Tender', title: t.title, url: `/tenders/${t.slug}`, date: t.publishDate, snippet: [t.tenderNo, excerpt(t.description, 120)].filter(Boolean).join(' · ') })),
    ...awards.map((a) => ({ type: 'Achievement', title: a.title, url: `/achievements/${a.slug}`, snippet: [a.awardee, a.year].filter(Boolean).join(' · ') })),
    ...events.map((n) => ({ type: 'Event', title: n.title, url: `/events/${n.slug}`, date: n.date, snippet: excerpt(n.description, 140) })),
    ...news.map((n) => ({ type: 'News', title: n.title, url: `/news/${n.slug}`, date: n.date, snippet: excerpt(n.summary, 140) })),
    ...teachers.map((t) => ({ type: 'Teacher', title: t.name, url: `/teachers/${t.slug}`, snippet: [t.designation, t.subject].filter(Boolean).join(' · ') })),
    ...albums.map((a) => ({ type: 'Gallery', title: a.title, url: `/gallery/${a.slug}`, snippet: excerpt(a.description, 140) })),
    ...docs.map((d) => ({ type: 'Document', title: d.title, url: '/documents', snippet: d.category })),
  ];
}
