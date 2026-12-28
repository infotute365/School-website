// Upload handling: strict type sniffing, size limits, image compression (sharp → WebP + thumbnail).
// Files go to UPLOAD_DIR on disk by default, or to Cloudinary when its three env vars are set.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { env } from './env.js';
import { HttpError } from './api.js';

import { splitFocus } from './imageFocus.js';
export const uploadRoot = () => path.resolve(env.UPLOAD_DIR);
const useCloudinary = () => !!(env.CLOUDINARY.cloud && env.CLOUDINARY.key && env.CLOUDINARY.secret);

export function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('latin1') === 'GIF8') return 'gif';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return 'zip'; // docx / xlsx
  if (buf.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return 'ole'; // doc / xls
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') return 'mp4';
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'webm';
  return null;
}

const IMAGE = new Set(['jpeg', 'png', 'gif', 'webp']);
const KINDS = { image: IMAGE, document: new Set(['pdf']), video: new Set(['mp4', 'webm']), office: new Set(['pdf', 'zip', 'ole']) };
const OFFICE_EXT = { zip: ['docx', 'xlsx'], ole: ['doc', 'xls'] };

function rand() {
  return crypto.randomBytes(12).toString('hex');
}

async function putLocal(rel, buf) {
  const full = path.join(uploadRoot(), rel);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, buf);
  return `/api/files/${rel.split(path.sep).join('/')}`;
}

async function putCloudinary(buf, { resourceType, publicId, folder = 'school-cms' }) {
  const { cloud, key, secret } = env.CLOUDINARY;
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`;
  const signature = crypto.createHash('sha1').update(toSign + secret).digest('hex');
  const form = new FormData();
  form.append('file', new Blob([buf]));
  form.append('api_key', key);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);
  form.append('public_id', publicId);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/${resourceType}/upload`, { method: 'POST', body: form });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.secure_url) throw new HttpError(502, 'Cloud storage upload failed: ' + (j.error?.message || r.status));
  return j.secure_url;
}

/**
 * @param {File} file  – a web File from request.formData()
 * @param {'image'|'document'|'video'} kind
 * @returns {{url:string, thumb?:string, name:string, size:number, type:string}}
 */
export async function saveUpload(file, kind = 'image', opts = {}) {
  if (!file || typeof file.arrayBuffer !== 'function') throw new HttpError(400, 'No file received.');
  const max = env.LIMITS[kind];
  if (!max) throw new HttpError(400, 'Unknown upload kind.');
  if (file.size > max) throw new HttpError(413, `File is too large. Maximum for ${kind}s is ${Math.round(max / 1048576)} MB.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !KINDS[kind].has(type)) {
    const allowed = kind === 'image' ? 'JPG, PNG, GIF or WebP images' : kind === 'document' ? 'PDF files' : kind === 'office' ? 'PDF, Word or Excel files' : 'MP4 or WebM videos';
    throw new HttpError(415, `Unsupported file type. Please upload ${allowed}.`);
  }
  // Office files: the extension must match what the bytes are (docx/xlsx are zips, doc/xls are OLE).
  let officeExt = null;
  if (kind === 'office') {
    if (type === 'pdf') officeExt = 'pdf';
    else {
      const given = String(file.name || '').split('.').pop().toLowerCase();
      if (!OFFICE_EXT[type].includes(given)) throw new HttpError(415, 'Unsupported file type. Please upload a PDF, Word (.doc, .docx) or Excel (.xls, .xlsx) file.');
      officeExt = given;
    }
  }
  const d = new Date();
  // opts.private: applicant CVs live under private/ — never served by the public files route, only through the admin panel.
  const dir = `${opts.private ? 'private/' : ''}${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  const id = rand();
  const name = String(file.name || 'file').replace(/[^\w.\- ]+/g, '').slice(0, 120);

  if (kind === 'image') {
    let out, thumb;
    try {
      const img = sharp(buf, { animated: type === 'gif', limitInputPixels: 60e6 }).rotate();
      out = await img.clone().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      thumb = await sharp(buf, { limitInputPixels: 60e6 }).rotate().resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
    } catch {
      throw new HttpError(415, 'That image could not be processed. It may be corrupt.');
    }
    if (useCloudinary()) {
      const url = await putCloudinary(out, { resourceType: 'image', publicId: id });
      return { url, thumb: url.replace('/upload/', '/upload/w_480,c_limit,q_auto,f_auto/'), name, size: out.length, type: 'image/webp' };
    }
    const url = await putLocal(`${dir}/${id}.webp`, out);
    const thumbUrl = await putLocal(`${dir}/${id}-t.webp`, thumb);
    return { url, thumb: thumbUrl, name, size: out.length, type: 'image/webp' };
  }

  const ext = kind === 'document' ? 'pdf' : kind === 'office' ? officeExt : type;
  if (useCloudinary() && !opts.private) {
    const url = await putCloudinary(buf, { resourceType: kind === 'document' || kind === 'office' ? 'raw' : 'video', publicId: `${id}.${ext}` });
    return { url, name, size: buf.length, type };
  }
  const url = await putLocal(`${dir}/${id}.${ext}`, buf);
  return { url, name, size: buf.length, type };
}

// Best-effort removal of a locally stored file (and its thumbnail) when a record is deleted.
export async function removeFile(url) {
  if (typeof url !== 'string') return;
  url = splitFocus(url).src;
  if (!url.startsWith('/api/files/')) return;
  const rel = url.slice('/api/files/'.length);
  const targets = [rel, rel.replace(/\.webp$/, '-t.webp')];
  for (const t of targets) {
    const full = path.resolve(uploadRoot(), t);
    if (!full.startsWith(uploadRoot() + path.sep)) continue;
    await fs.unlink(full).catch(() => {});
  }
}

export const MIME = {
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
  '.pdf': 'application/pdf', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
