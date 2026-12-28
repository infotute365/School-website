import fs from 'node:fs/promises';
import path from 'node:path';
import { uploadRoot, MIME } from '@/lib/storage.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req, { params }) {
  const rel = (params.path || []).join('/');
  if (rel.split('/')[0] === 'private') return new Response('Not found', { status: 404 }); // applicant CVs: admin panel only
  const full = path.resolve(uploadRoot(), rel);
  const ext = path.extname(full).toLowerCase();
  // Block traversal and anything that is not an allow-listed media type.
  if (!full.startsWith(uploadRoot() + path.sep) || !MIME[ext]) return new Response('Not found', { status: 404 });
  let buf;
  try {
    buf = await fs.readFile(full);
  } catch {
    return new Response('Not found', { status: 404 });
  }
  const sp = req.nextUrl.searchParams;
  const headers = {
    'Content-Type': MIME[ext],
    'Content-Length': String(buf.length),
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  };
  // (A CSP "sandbox" would stop Chrome's built-in PDF viewer, so it is applied to non-PDF files only.)
  if (ext !== '.pdf') headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; sandbox";
  if (['.doc', '.docx', '.xls', '.xlsx'].includes(ext)) {
    const name = (sp.get('name') || 'document').replace(/[^\w\- ]+/g, '').trim().slice(0, 80) || 'document';
    headers['Content-Disposition'] = `attachment; filename="${name}${ext}"`;
  }
  if (ext === '.pdf') {
    const name = (sp.get('name') || 'document').replace(/[^\w\- ]+/g, '').trim().slice(0, 80) || 'document';
    headers['Content-Disposition'] = `${sp.get('download') ? 'attachment' : 'inline'}; filename="${name}.pdf"`;
  }
  return new Response(buf, { headers });
}
