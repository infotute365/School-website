// Date-range clean-up of old records (server only). Shared by the preview and the delete action.
import { Vacancy, JobApplication, Tender, Notice, News, Event, CalendarEvent, GalleryAlbum, GalleryImage, Topper } from '../models/index.js';
import { parseStartYear } from './session.js';
export { CLEAN_MODULES } from './cleanupModules.js';

async function filterFor(key, from, to, startMonth) {
  const range = (f) => ({ [f]: { $gte: from, $lte: to } });
  switch (key) {
    case 'notices': return [Notice, range('publishDate')];
    case 'vacancies': return [Vacancy, range('publishDate')];
    case 'applications': return [JobApplication, range('createdAt')];
    case 'tenders': return [Tender, range('publishDate')];
    case 'news': return [News, range('date')];
    case 'events': return [Event, range('date')];
    case 'calendar': return [CalendarEvent, range('startDate')];
    case 'gallery': return [GalleryAlbum, { $or: [range('eventDate'), { eventDate: null, ...range('createdAt') }] }];
    case 'toppers': {
      const years = (await Topper.distinct('academicYear')).filter((y) => {
        const sy = parseStartYear(y);
        if (!sy) return false;
        const d = new Date(Date.UTC(sy, startMonth - 1, 1));
        return d >= from && d <= to;
      });
      return [Topper, { academicYear: { $in: years } }];
    }
    default: return null;
  }
}

export async function cleanupCounts(keys, from, to, startMonth = 4) {
  const out = {};
  for (const k of keys) {
    const f = await filterFor(k, from, to, startMonth);
    if (!f) continue;
    out[k] = await f[0].countDocuments(f[1]);
    if (k === 'gallery') {
      const ids = (await GalleryAlbum.find(f[1]).select('_id').lean()).map((a) => a._id);
      out.galleryPhotos = ids.length ? await GalleryImage.countDocuments({ album: { $in: ids } }) : 0;
    }
  }
  return out;
}

export async function cleanupDelete(keys, from, to, startMonth = 4) {
  const out = {};
  for (const k of keys) {
    const f = await filterFor(k, from, to, startMonth);
    if (!f) continue;
    if (k === 'gallery') {
      const ids = (await GalleryAlbum.find(f[1]).select('_id').lean()).map((a) => a._id);
      out.galleryPhotos = ids.length ? (await GalleryImage.deleteMany({ album: { $in: ids } })).deletedCount : 0;
    }
    if (k === 'applications') { // private CV files go with the records
      const { removeFile } = await import('./storage.js');
      for (const a of await JobApplication.find(f[1]).select('cvFile').lean()) if (a.cvFile) await removeFile(a.cvFile);
    }
    out[k] = (await f[0].deleteMany(f[1])).deletedCount;
  }
  return out;
}
