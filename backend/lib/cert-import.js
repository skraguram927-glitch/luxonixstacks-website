'use strict';
const fs = require('fs');
const path = require('path');
const config = require('./config');
const db = require('./db');
const { nowIso, clean, isEmail } = require('./utils');
const internship = require('./internship');

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch === '\r') { /* skip */ }
    else field += ch;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(v => String(v || '').trim() !== ''));
}

function readCsv(buffer) {
  const rows = parseCsv(buffer.toString('utf8'));
  if (!rows.length) return [];
  const headers = rows[0].map(h => String(h || '').trim().toLowerCase());
  return rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = r[i] === undefined ? '' : String(r[i]).trim(); });
    return obj;
  });
}

function readXlsx(buffer) {
  let XLSX;
  try { XLSX = require('xlsx'); }
  catch (e) { throw new Error('Excel import requires the "xlsx" package. Run: npm install'); }
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: '' });
}

function normalizeRow(row) {
  const get = (...keys) => {
    for (const k of keys) {
      const found = Object.keys(row).find(h => h.toLowerCase().replace(/[^a-z0-9]/g, '') === k.toLowerCase().replace(/[^a-z0-9]/g, ''));
      if (found !== undefined && row[found] !== undefined && row[found] !== null && String(row[found]).trim() !== '') return String(row[found]).trim();
    }
    return '';
  };
  const number = get('certificate_number', 'certificatenumber', 'certificate no', 'cert no', 'certificate_id').toUpperCase().replace(/\s+/g, '-');
  const referenceNumber = get('reference_number', 'referencenumber', 'reference no', 'reference_no', 'ref_no', 'reference').toUpperCase().replace(/\s+/g, '');
  const candidate = get('candidate_name', 'candidatename', 'candidate', 'name', 'student_name', 'intern_name');
  const mobileRaw = get('mobile', 'mobile_number', 'mobilenumber', 'phone', 'phone_number', 'contact');
  let mobile = mobileRaw.replace(/[^0-9]/g, '');
  if (mobile.length === 10) mobile = '+91' + mobile;
  else if (mobile.length === 12 && mobile.startsWith('91')) mobile = '+91' + mobile.slice(2);
  else if (mobile.length === 11 && mobile.startsWith('0')) mobile = '+91' + mobile.slice(1);
  const email = get('email', 'email_address', 'emailaddress', 'registered_email', 'mail').toLowerCase();
  const program = get('program', 'programme', 'internship', 'course', 'internship_program', 'program_name');
  const start = get('start_date', 'startdate', 'from_date', 'from');
  const end = get('end_date', 'enddate', 'to_date', 'to');
  const issued = get('issued_on', 'issuedon', 'issue_date', 'issued_date');
  const status = get('status') || 'Active';
  const notes = get('notes', 'remarks', 'note');
  return { number, referenceNumber, candidate, mobile, email, program, start, end, issued, status, notes };
}

async function importRows(rows, createdBy) {
  const now = nowIso();
  let inserted = 0, updated = 0, skipped = 0;
  const errors = [];
  for (let i = 0; i < rows.length; i++) {
    const r = normalizeRow(rows[i]);
    if (!r.number || !r.candidate || !r.mobile || !r.program) { skipped++; errors.push(`Row ${i + 2}: certificate number, candidate name, mobile and programme are required.`); continue; }
    if (!/^[A-Z0-9][A-Z0-9-]{3,79}$/.test(r.number)) { skipped++; errors.push(`Row ${i + 2}: invalid certificate number "${r.number}".`); continue; }
    if (!/^\+91[0-9]{10}$/.test(r.mobile)) { skipped++; errors.push(`Row ${i + 2}: invalid mobile number.`); continue; }
    if (r.email && !isEmail(r.email)) { skipped++; errors.push(`Row ${i + 2}: invalid email address "${r.email}".`); continue; }
    if (r.referenceNumber && !/^[A-Z0-9][A-Z0-9-]{3,79}$/.test(r.referenceNumber)) { skipped++; errors.push(`Row ${i + 2}: invalid reference number "${r.referenceNumber}".`); continue; }
    const existing = await db.get('SELECT id, email, reference_number FROM internship_certificates WHERE upper(certificate_number) = ?', [r.number]);
    if (existing) {
      const email = r.email || existing.email || '';
      let ref = existing.reference_number || '';
      if (!ref) ref = r.referenceNumber || await internship.nextReferenceNumber();
      await db.run('UPDATE internship_certificates SET reference_number = ?, candidate_name = ?, mobile = ?, email = ?, program = ?, start_date = ?, end_date = ?, issued_on = ?, status = ?, notes = ?, updated_at = ? WHERE id = ?', [ref, r.candidate, r.mobile, email, r.program, r.start, r.end, r.issued, r.status, r.notes, now, existing.id]);
      updated++;
    } else {
      let ref = r.referenceNumber || await internship.nextReferenceNumber();
      if (await internship.referenceExists(ref)) {
        if (r.referenceNumber) { skipped++; errors.push(`Row ${i + 2}: reference number "${r.referenceNumber}" already exists.`); continue; }
        ref = await internship.nextReferenceNumber();
      }
      await db.run('INSERT INTO internship_certificates (certificate_number, reference_number, candidate_name, mobile, email, program, start_date, end_date, issued_on, status, notes, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [r.number, ref, r.candidate, r.mobile, r.email || '', r.program, r.start, r.end, r.issued || now.slice(0, 10), r.status, r.notes, createdBy || null, now, now]);
      inserted++;
    }
  }
  return { ok: true, inserted, updated, skipped, errors: errors.slice(0, 20), total: rows.length };
}

async function importFile(filename, buffer, createdBy) {
  const ext = path.extname(String(filename || '')).toLowerCase();
  let rows;
  if (ext === '.csv' || ext === '.txt') rows = readCsv(buffer);
  else if (ext === '.xlsx' || ext === '.xls') rows = readXlsx(buffer);
  else throw new Error('Please upload a .csv or .xlsx file.');
  return importRows(rows, createdBy);
}

let lastSync = { mtime: 0, file: '' };
async function syncFromDataDir(force = false) {
  const dir = path.join(config.root, 'data');
  const candidates = ['internship-certificates.xlsx', 'internship-certificates.csv'].map(f => path.join(dir, f));
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue;
      const stat = fs.statSync(file);
      if (!force && lastSync.file === file && lastSync.mtime === stat.mtimeMs) return null;
      const result = await importFile(file, fs.readFileSync(file), null);
      lastSync = { mtime: stat.mtimeMs, file };
      console.log(`[cert-import] ${path.basename(file)}: ${result.inserted} added, ${result.updated} updated, ${result.skipped} skipped`);
      return result;
    } catch (e) {
      console.error('[cert-import] failed:', e.message);
    }
  }
  return null;
}

module.exports = { importFile, importRows, syncFromDataDir, parseCsv };
