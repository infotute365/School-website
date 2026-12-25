// Excel (.xlsx) import / template for the academic calendar. Server only.
import ExcelJS from 'exceljs';
import { CalendarEvent } from '../models/index.js';
import { CALENDAR_TYPES } from './resources.js';

const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const ymd = (d) => d.toISOString().slice(0, 10);
const utc = (y, m, d) => { const x = new Date(Date.UTC(y, m, d)); return x.getUTCFullYear() === y && x.getUTCMonth() === m && x.getUTCDate() === d ? x : null; };

/** Excel date cell / text → UTC-midnight Date, or null. Day comes before month for 15/04/2026. */
export function parseDate(v) {
  if (v == null || v === '') return null;
  if (v instanceof Date) return isNaN(v) ? null : new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000) : null;
  const s = String(v).trim().replace(/(\d)(st|nd|rd|th)\b/gi, '$1').replace(/,/g, ' ').replace(/\s+/g, ' ');
  let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return utc(+m[1], +m[2] - 1, +m[3]);
  if ((m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})$/))) return utc(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
  if ((m = s.match(/^(\d{1,2})[-/. ]([A-Za-z]{3,})[-/. ](\d{2,4})$/)) && MON[m[2].slice(0, 3).toLowerCase()] != null) return utc(+m[3] < 100 ? 2000 + +m[3] : +m[3], MON[m[2].slice(0, 3).toLowerCase()], +m[1]);
  if ((m = s.match(/^([A-Za-z]{3,})[-/. ](\d{1,2})[-/. ](\d{4})$/)) && MON[m[1].slice(0, 3).toLowerCase()] != null) return utc(+m[3], MON[m[1].slice(0, 3).toLowerCase()], +m[2]);
  return null;
}

export function guessType(raw, title = '') {
  const s = `${raw || ''}`.toLowerCase().trim();
  const keys = CALENDAR_TYPES.map(([k]) => k);
  if (keys.includes(s)) return { type: s, matched: !!s };
  const hit = CALENDAR_TYPES.find(([k, l]) => s && (l.toLowerCase() === s || s.includes(k) || k.includes(s)));
  if (hit) return { type: hit[0], matched: true };
  const t = `${s} ${title}`.toLowerCase();
  if (/holiday|vacation|break|closed|jayanti|diwali|holi|eid|christmas|puja|republic day|independence day|gandhi/.test(t)) return { type: 'holiday', matched: !!s };
  if (/exam|test|assessment|unit test|term|board|practical/.test(t)) return { type: 'exam', matched: !!s };
  if (/ptm|parent/.test(t)) return { type: 'ptm', matched: !!s };
  return { type: 'activity', matched: !s ? false : false };
}

const HEAD = {
  start: /^(start\s*)?(date|from|on)$|^start/, end: /^(end|to|till|until)\b/, title: /title|event|name|occasion|activity|particular|subject/,
  type: /type|categor|kind/, description: /desc|detail|remark|note/,
};

export async function parseWorkbook(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets.find((w) => w.rowCount > 0) || wb.worksheets[0];
  if (!ws) return [];
  const val = (c) => {
    let v = c?.value;
    if (v && typeof v === 'object' && !(v instanceof Date)) v = v.result ?? v.text ?? (Array.isArray(v.richText) ? v.richText.map((x) => x.text).join('') : '');
    return v;
  };
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (row, n) => rows.push({ n, cells: Array.from({ length: Math.min(row.cellCount, 12) }, (_, i) => val(row.getCell(i + 1))) }));
  if (!rows.length) return [];
  // header row?
  const first = rows[0].cells.map((c) => String(c ?? '').toLowerCase().trim());
  const isHead = first.some((h) => HEAD.title.test(h)) && first.some((h) => HEAD.start.test(h) || /date/.test(h));
  const col = { start: 0, end: 1, title: 2, type: 3, description: 4 };
  if (isHead) {
    const idx = {};
    first.forEach((h, i) => {
      if (!h) return;
      for (const k of ['title', 'end', 'type', 'description', 'start']) if (idx[k] == null && HEAD[k].test(h)) { idx[k] = i; break; }
    });
    Object.assign(col, { start: idx.start ?? 0, end: idx.end ?? -1, title: idx.title ?? 2, type: idx.type ?? -1, description: idx.description ?? -1 });
  }
  return rows.slice(isHead ? 1 : 0).map(({ n, cells }) => ({
    row: n, start: cells[col.start], end: col.end >= 0 ? cells[col.end] : '', title: cells[col.title], type: col.type >= 0 ? cells[col.type] : '', description: col.description >= 0 ? cells[col.description] : '',
  })).filter((r) => [r.start, r.title, r.end].some((x) => x != null && String(x).trim() !== ''));
}

/** Validate rows; returns [{row,title,type,start,end,description,status,message}]. */
export async function checkRows(raw, replaceRange = null) {
  const q = replaceRange ? { $or: [{ startDate: { $lt: replaceRange.from } }, { startDate: { $gt: replaceRange.to } }] } : {};
  const existing = new Set((await CalendarEvent.find(q).select('title startDate').lean()).map((e) => `${String(e.title).toLowerCase()}|${ymd(e.startDate)}`));
  const seen = new Set();
  return raw.slice(0, 600).map((r) => {
    const title = String(r.title ?? '').trim().slice(0, 200);
    const start = parseDate(r.start);
    const end = r.end === '' || r.end == null ? null : parseDate(r.end);
    const { type, matched } = guessType(r.type, title);
    const out = { row: r.row, title, type, start: start ? ymd(start) : '', end: end && start && ymd(end) !== ymd(start) ? ymd(end) : '', description: String(r.description ?? '').trim().slice(0, 600), status: 'ok', message: matched ? '' : r.type ? `Type “${r.type}” not recognised – set to ${type}` : `Type guessed: ${type}` };
    if (!title) return { ...out, status: 'error', message: 'Title is missing' };
    if (!start) return { ...out, status: 'error', message: `Invalid date “${r.start ?? ''}”` };
    if (r.end !== '' && r.end != null && !end) return { ...out, status: 'error', message: `Invalid end date “${r.end}”` };
    if (end && end < start) return { ...out, status: 'error', message: 'End date is before the start date' };
    const key = `${title.toLowerCase()}|${out.start}`;
    if (existing.has(key) || seen.has(key)) return { ...out, status: 'duplicate', message: existing.has(key) ? 'Already in the calendar' : 'Repeated in this file' };
    seen.add(key);
    return out;
  });
}

export async function templateBuffer() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Academic calendar');
  ws.columns = [{ header: 'Date', key: 'd', width: 16 }, { header: 'End date', key: 'e', width: 16 }, { header: 'Title', key: 't', width: 44 }, { header: 'Type', key: 'y', width: 18 }, { header: 'Description', key: 'x', width: 50 }];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B2A55' } };
  const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
  ws.addRows([
    { d: D(2026, 4, 1), e: null, t: 'New session begins', y: 'activity', x: 'Classes start for all' },
    { d: D(2026, 5, 25), e: D(2026, 6, 30), t: 'Summer vacation', y: 'holiday', x: '' },
    { d: D(2026, 10, 5), e: D(2026, 10, 14), t: 'Half-yearly examinations', y: 'exam', x: 'Date sheet on the notice board' },
    { d: D(2026, 12, 19), e: null, t: 'Parent-teacher meeting (Classes 1-5)', y: 'ptm', x: '' },
  ]);
  ws.getColumn('d').numFmt = 'dd-mmm-yyyy'; ws.getColumn('e').numFmt = 'dd-mmm-yyyy';
  ws.dataValidations.add('D2:D500', { type: 'list', allowBlank: true, formulae: ['"holiday,exam,ptm,activity,other"'] });
  const help = wb.addWorksheet('Help');
  help.addRows([['Fill the first sheet, one entry per row, then upload it in Admin → Academic calendar → Import from Excel.'], [''], ['Date: real Excel date, or text like 15/04/2026, 15-Apr-2026 or 2026-04-15 (day before month).'], ['End date: optional, for entries that last several days.'], ['Type: ' + CALENDAR_TYPES.map(([k, l]) => `${k} (${l})`).join(', ') + '. Leave blank to guess from the title.'], ['Rows already in the calendar (same title and date) are skipped.']]);
  help.getColumn(1).width = 120;
  return Buffer.from(await wb.xlsx.writeBuffer());
}
