import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { GalleryImage, GalleryAlbum, ChangeRequest } from '@/models/index.js';
import { saveUpload } from '@/lib/storage.js';
import { plain } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';
import { videoEmbed } from '@/lib/utils.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function album(params) {
  if (!isOid(params.albumId)) throw new HttpError(400, 'Invalid album.');
  const a = await GalleryAlbum.findById(params.albumId);
  if (!a) throw new HttpError(404, 'Album not found.');
  return a;
}

export const GET = route(async ({ params }) => {
  const a = await album(params);
  const imgs = await GalleryImage.find({ album: a._id }).sort({ order: 1, createdAt: 1 }).lean();
  return { album: plain(a), items: imgs.map((i) => plain(i)) };
}, { auth: 'gallery' });

// multipart: file (many), caption (optional)  — or — videoUrl (YouTube / Vimeo link) + caption
export const POST = route(async ({ req, params, user, ip }) => {
  const a = await album(params);
  const form = await req.formData();
  const direct = can(user, 'publish');
  const last = await GalleryImage.findOne({ album: a._id }).sort({ order: -1 }).select('order').lean();
  let order = (last?.order ?? -1) + 1;
  const created = [];
  const failures = [];
  const caption = String(form.get('caption') || '').slice(0, 200);

  const videoUrl = String(form.get('videoUrl') || '').trim();
  if (videoUrl) {
    if (!videoEmbed(videoUrl)) throw new HttpError(422, 'Paste a YouTube or Vimeo video link.');
    created.push(await GalleryImage.create({ album: a._id, type: 'video', url: videoUrl, caption, order: order++, pending: !direct, uploadedBy: user.id }));
  }
  const files = form.getAll('file').filter((f) => typeof f !== 'string');
  if (files.length > 40) throw new HttpError(400, 'Upload up to 40 photos at a time.');
  for (const f of files) {
    try {
      const kind = /^video\//.test(f.type) ? 'video' : 'image';
      const up = await saveUpload(f, kind);
      created.push(await GalleryImage.create({ album: a._id, type: kind, url: up.url, thumb: up.thumb, caption: caption || '', order: order++, pending: !direct, uploadedBy: user.id }));
    } catch (e) {
      failures.push({ name: f.name, error: e.message });
    }
  }
  if (!created.length) throw new HttpError(failures[0] ? 415 : 400, failures[0]?.error || 'Choose photos to upload.');

  if (direct) {
    if (!a.cover) { const first = created.find((c) => c.type === 'image'); if (first) { a.cover = first.thumb || first.url; await a.save(); } }
    await logActivity({ user, action: 'upload', resource: 'albums', docId: a._id, summary: `Added ${created.length} item(s) to album “${a.title}”`, ip });
    return { items: created.map((c) => plain(c)), failures };
  }
  const cr = await ChangeRequest.create({
    resource: 'albums', docId: String(a._id), action: 'publish-photos', data: { albumId: String(a._id), imageIds: created.map((c) => String(c._id)) },
    summary: `${user.name} added ${created.length} photo/video(s) to the album “${a.title}”`, requestedBy: user.id, requestedByName: user.name,
  });
  await logActivity({ user, action: 'submit', resource: 'albums', docId: a._id, summary: cr.summary, ip });
  return { items: created.map((c) => plain(c)), failures, pending: true, requestId: String(cr._id) };
}, { auth: 'gallery' });

// Reorder (administrators): { ids: [...] }
export const PUT = route(async ({ req, params, user }) => {
  if (!can(user, 'publish')) throw new HttpError(403, 'Only an administrator can reorder photos.');
  const a = await album(params);
  const { ids } = await readJson(req, 100_000);
  const clean = (Array.isArray(ids) ? ids : []).filter(isOid);
  await GalleryImage.bulkWrite(clean.map((id, i) => ({ updateOne: { filter: { _id: id, album: a._id }, update: { $set: { order: i } } } })));
  return { ok: true };
}, { auth: 'gallery' });
