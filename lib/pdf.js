'use strict';

/* Minimal dependency-free PDF generator (A4) used for fallback certificate and offer-letter documents. */

function pdfEscape(value) {
  const text = String(value == null ? '' : value)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u20B9/g, 'Rs.');
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (ch === '\\' || ch === '(' || ch === ')') out += '\\' + ch;
    else if (code < 32 || code > 255) out += '?';
    else out += ch;
  }
  return out;
}

function approxWidth(text, size) {
  return String(text || '').length * size * 0.52;
}

function createPage(width, height) {
  const ops = [];
  const page = {
    width, height,
    text(value, x, y, size = 12, font = 'F1', align = 'left') {
      const safe = pdfEscape(value);
      let px = x;
      if (align === 'center') px = x - approxWidth(value, size) / 2;
      else if (align === 'right') px = x - approxWidth(value, size);
      ops.push(`BT /${font} ${Number(size).toFixed(2)} Tf 1 0 0 1 ${px.toFixed(2)} ${y.toFixed(2)} Tm (${safe}) Tj ET`);
    },
    line(x1, y1, x2, y2, lw = 1) {
      ops.push(`${Number(lw).toFixed(2)} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    },
    rect(x, y, w, h, lw = 1) {
      ops.push(`${Number(lw).toFixed(2)} w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
    },
    wrap(value, x, y, maxWidth, size = 11, lineHeight = 16, font = 'F1') {
      const words = String(value || '').split(/\s+/).filter(Boolean);
      let line = '';
      let cy = y;
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (approxWidth(next, size) > maxWidth && line) {
          page.text(line, x, cy, size, font);
          cy -= lineHeight;
          line = word;
        } else line = next;
      }
      if (line) { page.text(line, x, cy, size, font); cy -= lineHeight; }
      return cy;
    },
    content() { return ops.join('\n'); }
  };
  return page;
}

function buildPdf(page) {
  const content = page.content();
  const contentBuffer = Buffer.from(content, 'latin1');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width.toFixed(2)} ${page.height.toFixed(2)}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`,
    Buffer.concat([
      Buffer.from(`<< /Length ${contentBuffer.length} >>\nstream\n`, 'latin1'),
      contentBuffer,
      Buffer.from('\nendstream', 'latin1')
    ]),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  ];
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
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(Buffer.from(xref + trailer, 'latin1'));
  return Buffer.concat(chunks);
}

function makeCertificatePdf(cert) {
  const width = 841.89;
  const height = 595.28;
  const page = createPage(width, height);
  page.rect(32, 32, width - 64, height - 64, 2);
  page.rect(42, 42, width - 84, height - 84, 0.8);
  page.text('LUXONIXSTACKS LLP', width / 2, height - 92, 18, 'F2', 'center');
  page.text('INTERNSHIP CERTIFICATE', width / 2, height - 145, 30, 'F2', 'center');
  page.line(width / 2 - 140, height - 160, width / 2 + 140, height - 160, 1);
  page.text('This is to certify that', width / 2, height - 205, 13, 'F1', 'center');
  page.text(cert.candidate_name || 'Intern', width / 2, height - 250, 27, 'F2', 'center');
  page.text('has successfully completed the internship programme', width / 2, height - 285, 12, 'F1', 'center');
  const program = cert.program || 'Internship Programme';
  page.text(program, width / 2, height - 325, program.length > 55 ? 14 : 18, 'F2', 'center');
  const period = `${cert.start_date || '-'} to ${cert.end_date || '-'}`;
  page.text(`Internship period: ${period}`, width / 2, height - 365, 12, 'F1', 'center');
  page.text(`Reference No: ${cert.reference_number || ''}    Certificate No: ${cert.certificate_number || ''}`, width / 2, height - 405, 11, 'F1', 'center');
  page.text(`Issued on: ${cert.issued_on || '-'}    Status: ${cert.status || 'Active'}`, width / 2, height - 428, 11, 'F1', 'center');
  page.line(width / 2 + 155, 125, width / 2 + 330, 125, 0.8);
  page.text('Managing Director', width / 2 + 242, 108, 11, 'F2', 'center');
  page.text('Luxonixstacks LLP, Mallur, Salem, Tamil Nadu 636203', width / 2, 72, 9, 'F1', 'center');
  return buildPdf(page);
}

function makeOfferLetterPdf(cert) {
  const width = 595.28;
  const height = 841.89;
  const page = createPage(width, height);
  const left = 56;
  const right = width - 56;
  page.text('LUXONIXSTACKS LLP', left, height - 72, 19, 'F2');
  page.text('Mallur, Salem, Tamil Nadu 636203', left, height - 92, 9, 'F1');
  page.line(left, height - 106, right, height - 106, 1.2);
  page.text(`Date: ${cert.issued_on || new Date().toISOString().slice(0, 10)}`, right, height - 134, 10, 'F1', 'right');
  page.text('INTERNSHIP OFFER LETTER', left, height - 170, 18, 'F2');
  page.text(`Reference No: ${cert.reference_number || ''}`, left, height - 196, 11, 'F2');
  page.text(`Certificate No: ${cert.certificate_number || ''}`, left, height - 214, 10, 'F1');
  let y = height - 252;
  page.text('To,', left, y, 11, 'F1'); y -= 18;
  page.text(cert.candidate_name || 'Candidate', left, y, 13, 'F2'); y -= 17;
  page.text(`Mobile: ${cert.mobile || '-'}`, left, y, 10, 'F1'); y -= 15;
  page.text(`Email: ${cert.email || '-'}`, left, y, 10, 'F1'); y -= 32;
  page.text(`Dear ${cert.candidate_name || 'Candidate'},`, left, y, 11, 'F1'); y -= 26;
  y = page.wrap(`We are pleased to offer you an internship for the programme "${cert.program || 'Internship Programme'}" at Luxonixstacks LLP. Your internship is scheduled from ${cert.start_date || '-'} to ${cert.end_date || '-'}.`, left, y, right - left, 11, 17, 'F1');
  y -= 14;
  y = page.wrap('During the internship you will work with our team, follow the firm\'s professional standards and confidentiality guidelines, and receive mentorship from senior team members. This offer is subject to satisfactory conduct and completion of the assigned internship responsibilities.', left, y, right - left, 11, 17, 'F1');
  y -= 14;
  y = page.wrap(`Reference Number: ${cert.reference_number || ''}`, left, y, right - left, 11, 17, 'F2');
  y = page.wrap(`Certificate Number: ${cert.certificate_number || ''}`, left, y, right - left, 11, 17, 'F1');
  y = page.wrap(`Issued on: ${cert.issued_on || '-'}`, left, y, right - left, 11, 17, 'F1');
  y -= 42;
  page.text('For Luxonixstacks LLP', left, y, 11, 'F1'); y -= 50;
  page.line(left, y, left + 170, y, 0.8);
  page.text('Authorised Signatory', left, y - 16, 10, 'F2');
  page.text('Managing Director', left, y - 30, 9, 'F1');
  page.text('This document is generated from the Luxonixstacks internship records system.', left, 52, 8, 'F1');
  return buildPdf(page);
}

module.exports = { makeCertificatePdf, makeOfferLetterPdf, buildPdf, createPage };
