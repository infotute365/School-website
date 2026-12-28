import { connectDB } from '@/lib/db.js';
import { Page, Notice, Event, News, Teacher, GalleryAlbum, Leader, Award, Alumnus, Tender, Vacancy } from '@/models/index.js';
import { env } from '@/lib/env.js';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const base = env.SITE_URL;
  const statics = ['', '/notices', '/gallery', '/events', '/news', '/teachers', '/staff', '/documents', '/toppers', '/academic-calendar', '/admission-enquiry', '/contact', '/leadership', '/alumni', '/student-council', '/achievements'];
  const out = statics.map((p) => ({ url: base + p, changeFrequency: 'weekly', priority: p === '' ? 1 : 0.7 }));
  try {
    await connectDB();
    const [pages, notices, events, news, teachers, albums, leaders, awards, alumni, tenders, vacancies] = await Promise.all([
      Page.find({ published: true, slug: { $ne: 'home' } }).select('slug updatedAt').lean(),
      Notice.find({ published: true }).select('slug updatedAt').sort({ publishDate: -1 }).limit(500).lean(),
      Event.find({ published: true }).select('slug updatedAt').lean(),
      News.find({ published: true }).select('slug updatedAt').lean(),
      Teacher.find({ published: true }).select('slug updatedAt').lean(),
      GalleryAlbum.find({ published: true }).select('slug updatedAt').lean(),
      Leader.find({ published: true }).select('slug updatedAt').lean(),
      Award.find({ published: true }).select('slug updatedAt').lean(),
      Alumnus.find({ published: true }).select('slug updatedAt').limit(1500).lean(),
      Tender.find({ published: true }).select('slug updatedAt').limit(500).lean(),
      Vacancy.find({ published: true }).select('slug updatedAt').limit(500).lean(),
    ]);
    const add = (prefix, rows) => rows.filter((r) => r.slug).forEach((r) => out.push({ url: `${base}${prefix}/${r.slug}`, lastModified: r.updatedAt, changeFrequency: 'monthly', priority: 0.5 }));
    add('/alumni', alumni); add('/tenders', tenders); add('/careers', vacancies); add('/leadership', leaders); add('/achievements', awards); add('', pages); add('/notices', notices); add('/events', events); add('/news', news); add('/teachers', teachers); add('/gallery', albums);
  } catch (e) {
    console.error('[sitemap] database unavailable:', e.message);
  }
  return out;
}
