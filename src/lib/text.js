export const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// RFC 4180 CSV with a UTF-8 BOM so Excel opens Indian-language text correctly.
export function toCsv(rows, columns) {
  const q = (v) => {
    let s = v === undefined || v === null ? '' : v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
    // Neutralise spreadsheet formula injection (=, +, -, @ at the start of a cell)
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = columns.map((c) => q(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => q(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(','));
  return '﻿' + [head, ...body].join('\r\n');
}
