import { route, readJson, HttpError, isOid } from '@/lib/api.js';
import { GalleryImage, GalleryAlbum } from '@/models/index.js';
import { plain, snapshot } from '@/lib/content.js';
import { can } from '@/lib/permissions.js';
import { logActivity } from '@/lib/audit.js';
import { removeFile } from '@/lib/storage.js';
import { withFocus } from '@/lib/imageFocus.js';

export const dynamic = 'force-dynamic';

async function load(params, user) {
  if (!isOid(params.id)) throw new HttpError(400, 'Invalid id.');
  const img = await GalleryImage.findById(params.id);
  if (!img) throw new HttpError(404, 'Photo not found.');
  // Editors can only touch their own not-yet-approved uploads; live photos need an administrator.
  if (!can(user, 'publish') && !(img.pending && String(img.uploadedBy) === user.id)) {
    throw new HttpError(403, 'Only an administrator can change or delete photos that are already live.');
  }
  return img;
}

export const PATCH = route(async ({ req, params, user, ip }) => {
  const img = await load(params, user);
  const body = await readJson(req, 10_000);
  if (body.caption !== undefined) img.caption = String(body.caption).trim().slice(0, 200);
  if (body.description !== undefined) img.description = String(body.description).trim().slice(0, 600);
  if (body.focus !== undefined && img.type === 'image') {
    const f = body.focus ? { x: Number(body.focus.x), y: Number(body.focus.y), zoom: Number(body.focus.zoom) } : null;
    if (f && ![f.x, f.y, f.zoom].every(Number.isFinite)) throw new HttpError(422, 'Invalid focus.');
    img.url = withFocus(img.url, f);
    if (img.thumb) img.thumb = withFocus(img.thumb, f);
  }
  await img.save();
  if (body.setCover && img.type === 'image') {
    await GalleryAlbum.updateOne({ _id: img.album }, { $set: { cover: img.thumb || img.url } });
  }
  await logActivity({ user, action: 'update', resource: 'albums', docId: img.album, summary: 'Edited a gallery photo', ip });
  return { item: plain(img) };
}, { auth: 'gallery' });

export const DELETE = route(async ({ params, user, ip }) => {
  const img = await load(params, user);
  await snapshot('gallery-images', img._id, plain(img), 'delete', user, 'Deleted photo');
  if (img.type === 'image') await removeFile(img.url);
  await img.deleteOne();
  await logActivity({ user, action: 'delete', resource: 'albums', docId: img.album, summary: 'Deleted a gallery photo', ip });
  return { deleted: true };
}, { auth: 'gallery' });
