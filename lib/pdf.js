'use strict';

/* Minimal dependency-free PDF generator (A4) used for certificate and offer-letter documents.
 * Supports vector lines/rectangles, colored text, and JPEG image XObjects (DCTDecode). */

const fs = require('fs');
const path = require('path');

const FONT_NAMES = {
  F1: 'Helvetica',
  F2: 'Helvetica-Bold',
  F3: 'Times-Bold',
  F4: 'Times-Italic',
  F5: 'Times-Roman'
};
const FONT_OBJECTS = { F1: 5, F2: 6, F3: 7, F4: 8, F5: 9 };

const NAVY = '#14234A';
const GOLD = '#C39A2B';
const GRAY = '#555B66';
const LIGHT_GRAY = '#6B7280';
const RULE = '#B8C2D3';
const TABLE_FILL = '#EEF2F8';
const LINK_BLUE = '#1F6FB2';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pdfEscape(value) {
  const text = String(value == null ? '' : value)
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u20B9/g, 'Rs.')
    .replace(/\u2022/g, '\x95')
    .replace(/\u00A0/g, ' ');
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (ch === '\\' || ch === '(' || ch === ')') out += '\\' + ch;
    else if (code < 32 || code > 255) out += '?';
    else out += ch;
  }
  return out;
}

function approxWidth(text, size, font = 'F1') {
  const factor = font === 'F3' || font === 'F4' || font === 'F5' ? 0.5 : 0.52;
  return String(text || '').length * size * factor;
}

function parseColor(color) {
  if (!color) return [0, 0, 0];
  if (Array.isArray(color) && color.length >= 3) return color.slice(0, 3).map(Number);
  const hex = String(color).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)].map(v => v / 255);
  }
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)].map(v => v / 255);
  }
  return [0, 0, 0];
}

function colorCmd(color, stroke) {
  const [r, g, b] = parseColor(color);
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} ${stroke ? 'RG' : 'rg'}`;
}

function parseJpegSize(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4 || buffer[0] !== 0xFF || buffer[1] !== 0xD8) {
    throw new Error('Not a valid JPEG image.');
  }
  let i = 2;
  while (i < buffer.length - 1) {
    while (i < buffer.length && buffer[i] === 0xFF) i++;
    if (i >= buffer.length) break;
    const marker = buffer[i++];
    if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) continue;
    if (marker === 0xD9 || marker === 0xDA) break;
    if (i + 1 >= buffer.length) break;
    const len = (buffer[i] << 8) | buffer[i + 1];
    if (len < 2 || i + len > buffer.length) break;
    const isSof = marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC;
    if (isSof && i + 7 < buffer.length) {
      return {
        height: (buffer[i + 3] << 8) | buffer[i + 4],
        width: (buffer[i + 5] << 8) | buffer[i + 6],
        components: buffer[i + 7]
      };
    }
    i += len;
  }
  throw new Error('Could not read JPEG dimensions.');
}

function createPage(width, height) {
  const ops = [];
  const images = [];
  const page = {
    width,
    height,
    images,
    info: {},
    text(value, x, y, size = 12, font = 'F1', align = 'left', color = null) {
      const safe = pdfEscape(value);
      let px = x;
      if (align === 'center') px = x - approxWidth(value, size, font) / 2;
      else if (align === 'right') px = x - approxWidth(value, size, font);
      ops.push(`BT /${font} ${Number(size).toFixed(2)} Tf ${colorCmd(color, false)} 1 0 0 1 ${px.toFixed(2)} ${y.toFixed(2)} Tm (${safe}) Tj ET`);
    },
    line(x1, y1, x2, y2, lw = 1, color = null) {
      ops.push(`${colorCmd(color, true)} ${Number(lw).toFixed(2)} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    },
    rect(x, y, w, h, lw = 1, color = null) {
      ops.push(`${colorCmd(color, true)} ${Number(lw).toFixed(2)} w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
    },
    fillRect(x, y, w, h, color = '#000000') {
      ops.push(`${colorCmd(color, false)} ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    },
    image(data, x, y, w, h) {
      if (!Buffer.isBuffer(data) || !data.length) return null;
      let entry = images.find(img => img.data === data);
      if (!entry) {
        const dims = parseJpegSize(data);
        entry = { data, name: `Im${images.length + 1}`, width: dims.width, height: dims.height, components: dims.components || 3 };
        images.push(entry);
      }
      const iw = Number(w || 0) || (Number(h || 0) * entry.width / entry.height) || entry.width;
      const ih = Number(h || 0) || (Number(w || 0) * entry.height / entry.width) || entry.height;
      ops.push(`q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /${entry.name} Do Q`);
      return entry;
    },
    wrap(value, x, y, maxWidth, size = 11, lineHeight = 16, font = 'F1', color = null) {
      const words = String(value || '').split(/\s+/).filter(Boolean);
      let line = '';
      let cy = y;
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (approxWidth(next, size, font) > maxWidth && line) {
          page.text(line, x, cy, size, font, 'left', color);
          cy -= lineHeight;
          line = word;
        } else line = next;
      }
      if (line) { page.text(line, x, cy, size, font, 'left', color); cy -= lineHeight; }
      return cy;
    },
    content() { return ops.join('\n'); }
  };
  return page;
}

function wrapLines(text, maxWidth, size, font = 'F1', firstIndent = 0) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  let limit = maxWidth - firstIndent;
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (line && approxWidth(next, size, font) > limit) {
      lines.push(line);
      line = word;
      limit = maxWidth;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function buildPdf(page) {
  const content = page.content();
  const contentBuffer = Buffer.from(content, 'latin1');
  const imageObjectsStart = 10;
  const xObjects = page.images.length
    ? ` /XObject << ${page.images.map((img, i) => `/${img.name} ${imageObjectsStart + i} 0 R`).join(' ')} >>`
    : '';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width.toFixed(2)} ${page.height.toFixed(2)}] /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R /F4 8 0 R /F5 9 0 R >>${xObjects} >> /Contents 4 0 R >>`,
    Buffer.concat([
      Buffer.from(`<< /Length ${contentBuffer.length} >>\nstream\n`, 'latin1'),
      contentBuffer,
      Buffer.from('\nendstream', 'latin1')
    ]),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>'
  ];
  for (const img of page.images) {
    const cs = img.components === 1 ? '/DeviceGray' : img.components === 4 ? '/DeviceCMYK' : '/DeviceRGB';
    objects.push(Buffer.concat([
      Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace ${cs} /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.data.length} >>\nstream\n`, 'latin1'),
      img.data,
      Buffer.from('\nendstream', 'latin1')
    ]));
  }
  const infoIndex = objects.length + 1;
  const title = page.info && page.info.title ? page.info.title : '';
  objects.push(`<< /Title (${pdfEscape(title)}) /Producer (Luxonixstacks PDF Generator) >>`);

  const chunks = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  let offset = chunks[0].length;
  const offsets = [0];
  objects.forEach((obj, index) => {
    const body = Buffer.isBuffer(obj) ? obj : Buffer.from(String(obj), 'latin1');
    const prefix = Buffer.from(`${index + 1} 0 obj\n`, 'latin1');
    const suffix = Buffer.from('\nendobj\n', 'latin1');
    offsets.push(offset);
    chunks.push(prefix, body, suffix);
    offset += prefix.length + body.length + suffix.length;
  });
  const xrefStart = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${infoIndex} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(Buffer.from(xref + trailer, 'latin1'));
  return Buffer.concat(chunks);
}

/* ---------- Asset loading ---------- */
const assetCache = new Map();
function loadAsset(name) {
  if (assetCache.has(name)) return assetCache.get(name);
  const candidates = [
    path.join(__dirname, 'assets', name),
    path.join(__dirname, '..', 'lib', 'assets', name),
    path.join(__dirname, '..', 'backend', 'lib', 'assets', name)
  ];
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        const data = fs.readFileSync(file);
        assetCache.set(name, data);
        return data;
      }
    } catch (err) {
      // try next location
    }
  }
  assetCache.set(name, null);
  return null;
}

function addImage(page, assetName, x, y, w, h) {
  const data = loadAsset(assetName);
  if (!data) return false;
  try { page.image(data, x, y, w, h); return true; } catch (err) { return false; }
}

/* ---------- Formatting helpers for direct/legacy calls ---------- */
function parseIsoDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || '').trim());
  if (!m) return null;
  const year = Number(m[1]); const month = Number(m[2]); const day = Number(m[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}
function formatLongDate(value, fallback = '-') {
  const d = parseIsoDate(value);
  if (!d) return value ? String(value) : fallback;
  return `${String(d.day).padStart(2, '0')} ${MONTHS[d.month - 1]} ${d.year}`;
}
function formatShortDate(value, fallback = '-') {
  const d = parseIsoDate(value);
  if (!d) return value ? String(value) : fallback;
  return `${String(d.day).padStart(2, '0')} ${SHORT_MONTHS[d.month - 1]} ${d.year}`;
}
function durationDays(start, end) {
  const a = parseIsoDate(start); const b = parseIsoDate(end);
  if (!a || !b) return '';
  const startMs = Date.UTC(a.year, a.month - 1, a.day);
  const endMs = Date.UTC(b.year, b.month - 1, b.day);
  if (endMs < startMs) return '';
  return Math.round((endMs - startMs) / 86400000) + 1;
}
function pick(cert, key, fallback = '') {
  const value = cert && cert[key];
  return value === undefined || value === null || String(value).trim() === '' ? fallback : value;
}

function makeCertificatePdf(cert = {}) {
  const width = 841.89;
  const height = 595.28;
  const page = createPage(width, height);
  page.info.title = 'Internship Certificate - Luxonixstacks LLP';

  const navy = NAVY;
  const gold = GOLD;
  const center = width / 2;

  // Borders: dark navy outer frame and thin gold inner frame.
  page.rect(26, 26, width - 52, height - 52, 6, navy);
  page.rect(36, 36, width - 72, height - 72, 1.2, gold);

  // Logo + registration line.
  addImage(page, 'logo.jpg', center - 56, 487, 112, 64.5);
  page.text('GSTIN: 33AANFL7062J1Z0  |  MSME Reg. No.: UDYAM-TN-20-0270195', center, 468, 7.5, 'F1', 'center', GRAY);

  // Title, certification lead-in and candidate name.
  page.text('CERTIFICATE OF INTERNSHIP', center, 431, 29, 'F3', 'center', navy);
  page.text('This is to certify that', center, 389, 11, 'F1', 'center', GRAY);
  const candidateName = String(pick(cert, 'candidate_name', 'Candidate'));
  const nameSize = candidateName.length > 34 ? 24 : candidateName.length > 26 ? 27 : 31;
  page.text(candidateName, center, 341, nameSize, 'F3', 'center', navy);
  page.line(center - 160, 321, center + 160, 321, 2.2, gold);

  // Body paragraph.
  const body = String(pick(cert, 'certificate_content',
    `${candidateName}, Successfully Completed A ${pick(cert, 'program', 'Internship Programme')} At LUXONIXSTACKS LLP From ${formatLongDate(pick(cert, 'start_date', '-'))} To ${formatLongDate(pick(cert, 'end_date', '-'))}, Gaining Practical Knowledge In Web Development. Every Challenge Ahead.`));
  let bodySize = 11.5;
  let bodyLineHeight = 18;
  let bodyLines = wrapLines(body, 660, bodySize, 'F1');
  if (bodyLines.length > 4) {
    bodySize = 10.5;
    bodyLineHeight = 16;
    bodyLines = wrapLines(body, 660, bodySize, 'F1');
  }
  if (bodyLines.length > 5) {
    bodySize = 9.5;
    bodyLineHeight = 14;
    bodyLines = wrapLines(body, 660, bodySize, 'F1');
  }
  let bodyY = 279;
  for (const line of bodyLines) {
    page.text(line, center, bodyY, bodySize, 'F1', 'center', '#222222');
    bodyY -= bodyLineHeight;
  }

  // Tagline.
  const taglineY = Math.max(184, Math.min(208, bodyY - 12));
  page.text('Learn boldly. Build carefully. Secure what you create.', center, taglineY, 11, 'F4', 'center', '#B08A1E');

  // Bottom-left reference block.
  const leftX = 70;
  const detailColor = '#3A4252';
  page.text(`Certificate ID: ${pick(cert, 'certificate_number', '-')}`, leftX, 130, 8.5, 'F1', 'left', detailColor);
  page.text(`Reference: ${pick(cert, 'reference_number', '-')}`, leftX, 117, 8.5, 'F1', 'left', detailColor);
  page.text(`Date of issue: ${pick(cert, 'issued_on_long', formatLongDate(pick(cert, 'issued_on', ''), '-'))}`, leftX, 104, 8.5, 'F1', 'left', detailColor);
  page.text(`Place: ${pick(cert, 'place', 'Salem, Tamil Nadu')}`, leftX, 91, 8.5, 'F1', 'left', detailColor);

  // Seal centered near the bottom.
  addImage(page, 'seal.jpg', center - 36, 62, 72, 72);

  // Signature and signatory block on the right.
  const sigCenter = 675;
  page.line(sigCenter - 100, 119, sigCenter + 100, 119, 1, navy);
  addImage(page, 'signature.jpg', sigCenter - 41, 120, 82, 55);
  page.text(pick(cert, 'signatory_name', 'Logeshwaran M'), sigCenter, 104, 9.5, 'F2', 'center', navy);
  page.text(pick(cert, 'signatory_title', 'Designated Partner, Authorised Signatory'), sigCenter, 91, 8, 'F1', 'center', navy);

  // Footer.
  page.text('Mallur, Salem, Tamil Nadu, India - 636203  |  luxonixstacks@gmail.com  |  www.luxonixstacks.in', center, 44, 7.5, 'F1', 'center', GRAY);

  return buildPdf(page);
}

function makeOfferLetterPdf(cert = {}) {
  const width = 595.28;
  const height = 841.89;
  const page = createPage(width, height);
  page.info.title = 'Luxonixstacks LLP - Internship Offer Letter';

  const navy = NAVY;
  const gold = GOLD;
  const center = width / 2;
  const left = 52;
  const right = width - 52;
  const contentWidth = right - left;

  // Letterhead: logo, tagline, address, registrations, navy rule.
  addImage(page, 'logo.jpg', center - 52, 747, 104, 59.9);
  page.text('LEARN \u2022 BUILD \u2022 GROW', center, 731, 7.5, 'F2', 'center', LINK_BLUE);
  page.text('Mallur, Salem, Tamil Nadu, India - 636203', center, 718, 8.5, 'F1', 'center', '#2B3445');
  page.text('GSTIN: 33AANFL7062J1Z0  |  MSME Reg. No.: UDYAM-TN-20-0270195', center, 706, 7.5, 'F1', 'center', GRAY);
  page.line(left, 692, right, 692, 1.6, navy);
  page.line(left, 689, right, 689, 0.4, navy);

  const candidateName = String(pick(cert, 'candidate_name', 'Candidate'));
  const role = String(pick(cert, 'role', pick(cert, 'program', 'Internship')));
  const startShort = pick(cert, 'start_date_short', formatShortDate(pick(cert, 'start_date', ''), '-'));
  const endShort = pick(cert, 'end_date_short', formatShortDate(pick(cert, 'end_date', ''), '-'));
  const startLong = pick(cert, 'start_date_long', formatLongDate(pick(cert, 'start_date', ''), '-'));
  const endLong = pick(cert, 'end_date_long', formatLongDate(pick(cert, 'end_date', ''), '-'));
  const issuedShort = pick(cert, 'issued_on_short', formatShortDate(pick(cert, 'issued_on', ''), '-'));
  const days = pick(cert, 'duration_days', String(durationDays(pick(cert, 'start_date', ''), pick(cert, 'end_date', '')) || ''));
  const durationText = pick(cert, 'duration', days ? `${days} days` : '-');

  // Reference/date and addressee.
  page.text(`Ref: ${pick(cert, 'reference_number', '-')}`, left, 674, 10, 'F1', 'left', '#1A1A1A');
  page.text(`Date: ${issuedShort}`, left, 659, 10, 'F1', 'left', '#1A1A1A');
  page.text(`To: ${candidateName.toUpperCase()}`, left, 633, 10.5, 'F2', 'left', navy);
  page.text('INTERNSHIP OFFER LETTER', center, 611, 14.5, 'F2', 'center', navy);
  page.text(`Subject: Offer of Internship - ${role}`, left, 579, 10.5, 'F2', 'left', navy);
  page.text(`Dear ${candidateName},`, left, 556, 10, 'F1', 'left', '#1A1A1A');

  const bodyColor = '#1A1A1A';
  const bodySize = 9.5;
  const bodyLineHeight = 14.5;

  // First paragraph.
  const para1 = `We are pleased to offer you an internship with LUXONIXSTACKS LLP for the position of ${role}, from ${startLong} to ${endLong}. We welcome you to our team and look forward to supporting your learning and professional development through practical assignments and project experience.`;
  let y = 538;
  const p1Lines = wrapLines(para1, contentWidth, bodySize, 'F1', 34);
  p1Lines.forEach((line, i) => {
    page.text(line, left + (i === 0 ? 34 : 0), y, bodySize, 'F1', 'left', bodyColor);
    y -= bodyLineHeight;
  });
  y -= 8;

  // Internship details table.
  const rows = [
    ['Position', role],
    ['Duration', durationText],
    ['Start date', startShort],
    ['End date', endShort],
    ['Reporting to', pick(cert, 'reporting_to', pick(cert, 'signatory_name', 'Logeshwaran M'))]
  ];
  const rowHeight = 20;
  const col1 = 185;
  let tableY = y - 10;
  for (const [label, value] of rows) {
    const rowBottom = tableY - rowHeight;
    page.fillRect(left, rowBottom, col1, rowHeight, TABLE_FILL);
    page.rect(left, rowBottom, contentWidth, rowHeight, 0.4, RULE);
    page.line(left + col1, rowBottom, left + col1, tableY, 0.4, RULE);
    page.text(label, left + 8, rowBottom + 6.5, 9, 'F2', 'left', navy);
    page.text(value, left + col1 + 8, rowBottom + 6.5, 9, 'F1', 'left', bodyColor);
    tableY = rowBottom;
  }
  y = tableY - 22;

  // Second paragraph.
  const para2 = `During the internship, you will work on tasks related to your assigned role and take part in relevant project activities under the guidance of your mentor or supervisor. You are expected to maintain regular attendance, complete assigned work responsibly and follow the Company's instructions and workplace policies. All internal, customer and project information must be kept confidential.`;
  const p2Lines = wrapLines(para2, contentWidth, bodySize, 'F1', 34);
  p2Lines.forEach((line, i) => {
    page.text(line, left + (i === 0 ? 34 : 0), y, bodySize, 'F1', 'left', bodyColor);
    y -= bodyLineHeight;
  });
  y -= 14;

  // Closing paragraph.
  const para3 = 'We are delighted to welcome you to LUXONIXSTACKS LLP and wish you a successful and rewarding internship.';
  const p3Lines = wrapLines(para3, contentWidth, bodySize, 'F1');
  p3Lines.forEach(line => {
    page.text(line, left, y, bodySize, 'F1', 'left', bodyColor);
    y -= bodyLineHeight;
  });
  y -= 16;
  page.text('Yours sincerely,', left, y, 10, 'F1', 'left', bodyColor);

  // Signature + seal block.
  const lineY = Math.max(126, y - 74);
  const sigLineStart = left + 8;
  const sigLineEnd = left + 178;
  const sigCenter = (sigLineStart + sigLineEnd) / 2;
  page.line(sigLineStart, lineY, sigLineEnd, lineY, 0.8, navy);
  addImage(page, 'signature.jpg', sigCenter - 43, lineY + 2, 86, 46);
  page.text(pick(cert, 'signatory_name', 'Logeshwaran M'), sigCenter, lineY - 14, 9.5, 'F2', 'center', navy);
  page.text(pick(cert, 'signatory_title', 'Designated Partner, Authorised Signatory'), sigCenter, lineY - 27, 8, 'F1', 'center', navy);

  // Seal on the right side of the signature block.
  const sealSize = 62;
  addImage(page, 'seal.jpg', right - sealSize - 6, lineY - 24, sealSize, sealSize);

  // Footer.
  page.text('GSTIN: 33AANFL7062J1Z0  \u2022  LUXONIXSTACKS@GMAIL.COM  \u2022  WWW.LUXONIXSTACKS.IN', center, 48, 6.8, 'F1', 'center', LIGHT_GRAY);

  return buildPdf(page);
}

module.exports = { makeCertificatePdf, makeOfferLetterPdf, buildPdf, createPage };
