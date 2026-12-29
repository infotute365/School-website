// Browser-side helpers for talking to the JSON API.
export async function api(url, { method = 'GET', body, form } = {}) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: form || (body !== undefined ? JSON.stringify(body) : undefined),
  });
  let j = null;
  try { j = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok) {
    const e = new Error(j?.error || `Request failed (${res.status})`);
    e.status = res.status;
    e.errors = j?.errors;
    throw e;
  }
  return j;
}

export async function uploadFiles(files, kind = 'image') {
  const form = new FormData();
  form.append('kind', kind);
  for (const f of files) form.append('file', f);
  return api('/api/admin/upload', { method: 'POST', form });
}

// Server returns [{path:'a.b[0].c', message}] — map to { 'a.b[0].c': message }
export function errorMap(e) {
  const m = {};
  for (const x of e?.errors || []) if (x.path && !m[x.path]) m[x.path] = x.message;
  return m;
}

export function defaultsFor(fields, base = {}) {
  const v = { ...base };
  for (const f of fields) {
    if (f.name in v || f.type === 'manage' || f.type === 'note') continue;
    if ('default' in f) v[f.name] = typeof f.default === 'function' ? f.default() : JSON.parse(JSON.stringify(f.default));
    else if (f.type === 'checkbox') v[f.name] = false;
    else if (f.type === 'list' || f.type === 'images' || f.type === 'tags') v[f.name] = [];
    else if (f.type === 'select') v[f.name] = Array.isArray(f.options?.[0]) ? f.options[0][0] : f.options?.[0] ?? '';
    else v[f.name] = '';
  }
  return v;
}
