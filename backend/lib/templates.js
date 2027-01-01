'use strict';
const db = require('./db');
const { createPage, buildPdf, makeCertificatePdf, makeOfferLetterPdf } = require('./pdf');
const { nowIso, clean } = require('./utils');

const TEMPLATE_KINDS = ['certificate', 'offer_letter'];

const TEMPLATE_META = {
  certificate: {
    label: 'Internship certificate template',
    description: 'HTML, HTM or TXT layout used when a certificate PDF is generated for a candidate.',
    defaultFileName: 'default-certificate-template.html'
  },
  offer_letter: {
    label: 'Offer letter template',
    description: 'HTML, HTM or TXT layout used when an offer letter PDF is generated for a candidate.',
    defaultFileName: 'default-offer-letter-template.html'
  }
};

const PLACEHOLDERS = [
  'candidate_name', 'certificate_number', 'reference_number', 'program',
  'start_date', 'end_date', 'issued_on', 'company_name', 'company_address',
  'email', 'mobile', 'status', 'certificate_content', 'offer_letter_content', 'today',
  'role', 'duration', 'duration_days', 'reporting_to', 'place',
  'signatory_name', 'signatory_title',
  'start_date_long', 'end_date_long', 'issued_on_long',
  'start_date_short', 'end_date_short', 'issued_on_short'
];

const COMPANY_NAME = 'Luxonixstacks LLP';
const COMPANY_ADDRESS = 'Mallur, Salem, Tamil Nadu 636203';

const DEFAULT_TEMPLATES = {
  certificate: `<div data-lxs-layout="certificate" style="width:841.89pt;height:595.28pt;border:6pt solid #14234A;box-sizing:border-box;padding:18pt;font-family:Helvetica,Arial,sans-serif;color:#14234A">
  <div style="border:1.2pt solid #C39A2B;height:100%;box-sizing:border-box;text-align:center;padding:14pt 28pt">
    <img src="assets/logo.jpg" alt="Luxonixstacks logo" style="height:64pt">
    <div style="font-size:7.5pt;color:#555B66;margin-top:4pt">GSTIN: 33AANFL7062J1Z0 &nbsp;|&nbsp; MSME Reg. No.: UDYAM-TN-20-0270195</div>
    <h1 style="font-family:'Times New Roman',serif;font-size:29pt;margin:14pt 0 8pt">CERTIFICATE OF INTERNSHIP</h1>
    <p style="font-size:11pt;color:#555B66;margin:0 0 12pt">This is to certify that</p>
    <h2 style="font-family:'Times New Roman',serif;font-size:31pt;margin:0">{{candidate_name}}</h2>
    <hr style="border:0;border-top:2.2pt solid #C39A2B;width:320pt;margin:8pt auto 22pt">
    <p style="font-size:11.5pt;line-height:18pt;margin:0 40pt 20pt">{{certificate_content}}</p>
    <p style="font-family:'Times New Roman',serif;font-style:italic;font-size:11pt;color:#B08A1E;margin:0 0 26pt">Learn boldly. Build carefully. Secure what you create.</p>
    <table style="width:100%;border:0;text-align:left;font-size:8.5pt">
      <tr>
        <td style="vertical-align:bottom;width:33%">
          Certificate ID: {{certificate_number}}<br>
          Reference: {{reference_number}}<br>
          Date of issue: {{issued_on_long}}<br>
          Place: {{place}}
        </td>
        <td style="vertical-align:bottom;width:34%;text-align:center"><img src="assets/seal.jpg" alt="Luxonixstacks seal" style="height:72pt"></td>
        <td style="vertical-align:bottom;width:33%;text-align:center">
          <img src="assets/signature.jpg" alt="Authorised signature" style="height:55pt"><br>
          <strong>{{signatory_name}}</strong><br>
          {{signatory_title}}
        </td>
      </tr>
    </table>
    <div style="font-size:7.5pt;color:#555B66;margin-top:10pt">Mallur, Salem, Tamil Nadu, India - 636203 &nbsp;|&nbsp; luxonixstacks@gmail.com &nbsp;|&nbsp; www.luxonixstacks.in</div>
  </div>
</div>`,
  offer_letter: `<div data-lxs-layout="offer_letter" style="width:595.28pt;height:841.89pt;padding:38pt 52pt;box-sizing:border-box;font-family:Helvetica,Arial,sans-serif;color:#1A1A1A">
  <div style="text-align:center">
    <img src="assets/logo.jpg" alt="Luxonixstacks logo" style="height:60pt">
    <div style="font-size:7.5pt;font-weight:bold;color:#1F6FB2">LEARN &bull; BUILD &bull; GROW</div>
    <div style="font-size:8.5pt;margin-top:3pt">Mallur, Salem, Tamil Nadu, India - 636203</div>
    <div style="font-size:7.5pt;color:#555B66">GSTIN: 33AANFL7062J1Z0 &nbsp;|&nbsp; MSME Reg. No.: UDYAM-TN-20-0270195</div>
  </div>
  <hr style="border:0;border-top:1.6pt solid #14234A;margin:10pt 0 14pt">
  <p style="margin:0;font-size:10pt">Ref: {{reference_number}}<br>Date: {{issued_on_short}}</p>
  <p style="margin:16pt 0 10pt;font-size:10.5pt;font-weight:bold">To: {{candidate_name}}</p>
  <h1 style="text-align:center;color:#14234A;font-size:14.5pt;margin:0 0 12pt">INTERNSHIP OFFER LETTER</h1>
  <p style="font-weight:bold;color:#14234A;font-size:10.5pt;margin:0 0 12pt">Subject: Offer of Internship - {{role}}</p>
  <p style="font-size:10pt;margin:0 0 12pt">Dear {{candidate_name}},</p>
  <p style="font-size:9.5pt;line-height:14.5pt;text-indent:34pt;margin:0 0 14pt">We are pleased to offer you an internship with LUXONIXSTACKS LLP for the position of {{role}}, from {{start_date_long}} to {{end_date_long}}. We welcome you to our team and look forward to supporting your learning and professional development through practical assignments and project experience.</p>
  <table style="width:100%;border-collapse:collapse;font-size:9pt;margin:0 0 18pt">
    <tr><td style="width:38%;background:#EEF2F8;border:0.4pt solid #B8C2D3;padding:4pt 8pt;font-weight:bold;color:#14234A">Position</td><td style="border:0.4pt solid #B8C2D3;padding:4pt 8pt">{{role}}</td></tr>
    <tr><td style="background:#EEF2F8;border:0.4pt solid #B8C2D3;padding:4pt 8pt;font-weight:bold;color:#14234A">Duration</td><td style="border:0.4pt solid #B8C2D3;padding:4pt 8pt">{{duration}}</td></tr>
    <tr><td style="background:#EEF2F8;border:0.4pt solid #B8C2D3;padding:4pt 8pt;font-weight:bold;color:#14234A">Start date</td><td style="border:0.4pt solid #B8C2D3;padding:4pt 8pt">{{start_date_short}}</td></tr>
    <tr><td style="background:#EEF2F8;border:0.4pt solid #B8C2D3;padding:4pt 8pt;font-weight:bold;color:#14234A">End date</td><td style="border:0.4pt solid #B8C2D3;padding:4pt 8pt">{{end_date_short}}</td></tr>
    <tr><td style="background:#EEF2F8;border:0.4pt solid #B8C2D3;padding:4pt 8pt;font-weight:bold;color:#14234A">Reporting to</td><td style="border:0.4pt solid #B8C2D3;padding:4pt 8pt">{{reporting_to}}</td></tr>
  </table>
  <p style="font-size:9.5pt;line-height:14.5pt;text-indent:34pt;margin:0 0 14pt">During the internship, you will work on tasks related to your assigned role and take part in relevant project activities under the guidance of your mentor or supervisor. You are expected to maintain regular attendance, complete assigned work responsibly and follow the Company's instructions and workplace policies. All internal, customer and project information must be kept confidential.</p>
  <p style="font-size:9.5pt;line-height:14.5pt;margin:0 0 14pt">We are delighted to welcome you to LUXONIXSTACKS LLP and wish you a successful and rewarding internship.</p>
  <p style="font-size:10pt;margin:0 0 54pt">Yours sincerely,</p>
  <table style="width:100%;border:0;text-align:left">
    <tr>
      <td style="vertical-align:bottom;width:55%">
        <img src="assets/signature.jpg" alt="Authorised signature" style="height:46pt"><br>
        <hr style="border:0;border-top:0.8pt solid #14234A;width:170pt;margin:2pt 0 6pt">
        <strong>{{signatory_name}}</strong><br>
        {{signatory_title}}
      </td>
      <td style="vertical-align:bottom;width:45%;text-align:right"><img src="assets/seal.jpg" alt="Luxonixstacks seal" style="height:62pt"></td>
    </tr>
  </table>
  <div style="text-align:center;font-size:6.8pt;color:#6B7280;margin-top:30pt">GSTIN: 33AANFL7062J1Z0 &bull; LUXONIXSTACKS@GMAIL.COM &bull; WWW.LUXONIXSTACKS.IN</div>
</div>`
};

function getDefaultTemplate(kind) {
  if (!TEMPLATE_KINDS.includes(kind)) throw new Error('Unknown template type.');
  return DEFAULT_TEMPLATES[kind];
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (m, n) => { try { return String.fromCodePoint(Number(n)); } catch { return ''; } });
}

function looksLikeHtml(content, fileName, mime) {
  const ext = String(fileName || '').toLowerCase();
  if (ext.endsWith('.html') || ext.endsWith('.htm')) return true;
  if (ext.endsWith('.txt')) return false;
  if (/html/i.test(String(mime || ''))) return true;
  return /<(!doctype|html|body|h[1-6]|p|div|br|table|ul|ol|li|strong|em)\b/i.test(String(content || ''));
}

function stripUnsafeHtml(html) {
  return String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|template|noscript|svg|math)[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|iframe|object|embed|template|noscript|svg|math)\b[^>]*\/?\s*>/gi, '');
}

function htmlToText(html) {
  let value = stripUnsafeHtml(html);
  value = value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|section|article|header|footer|table|ul|ol|blockquote)\s*>/gi, '\n')
    .replace(/<(li|tr|h[1-6])\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  value = stripUnsafeHtml(decodeEntities(value));
  return value
    .split(/\r?\n/)
    .map(line => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function renderTemplateText(templateContent, values, isHtml) {
  const raw = String(templateContent || '');
  const known = new Set(PLACEHOLDERS);
  const replace = (match, name) => {
    const key = String(name || '').trim().toLowerCase();
    if (!known.has(key)) return '';
    const value = values[key];
    return isHtml ? escapeHtml(value == null ? '' : value) : String(value == null ? '' : value);
  };
  const replaced = raw.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, replace);
  if (isHtml) return htmlToText(replaced);
  return replaced
    .split(/\r?\n/)
    .map(line => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
  return `${String(d.day).padStart(2, '0')} ${MONTH_NAMES[d.month - 1]} ${d.year}`;
}

function formatShortDate(value, fallback = '-') {
  const d = parseIsoDate(value);
  if (!d) return value ? String(value) : fallback;
  return `${String(d.day).padStart(2, '0')} ${SHORT_MONTH_NAMES[d.month - 1]} ${d.year}`;
}

function calculateDurationDays(start, end) {
  const a = parseIsoDate(start); const b = parseIsoDate(end);
  if (!a || !b) return '';
  const startMs = Date.UTC(a.year, a.month - 1, a.day);
  const endMs = Date.UTC(b.year, b.month - 1, b.day);
  if (endMs < startMs) return '';
  return Math.round((endMs - startMs) / 86400000) + 1;
}

function deriveRole(program) {
  const raw = String(program || '').trim();
  const stripped = raw.replace(/\s+(internship|intern|programme|program)$/i, '').trim();
  return stripped || raw || 'Intern';
}

function plainText(value) {
  return decodeEntities(String(value == null ? '' : value)
    .replace(/<(script|style|iframe|object|embed|template|noscript)[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function defaultCertificateContent(cert) {
  const name = plainText(cert.candidate_name || 'Intern');
  const program = plainText(cert.program || 'Internship Programme');
  const role = plainText(cert.role || deriveRole(program));
  const isProgramInternship = /internship|\bintern\b/i.test(program);
  const completed = isProgramInternship
    ? `${name} Successfully Completed A ${program}`
    : `${name}, a ${program}, Successfully Completed A ${role} Internship`;
  return `${completed} At ${COMPANY_NAME.toUpperCase()} From ${formatLongDate(cert.start_date)} To ${formatLongDate(cert.end_date)}, Gaining Practical Knowledge In Web Development. Every Challenge Ahead.`;
}

function defaultOfferLetterContent(cert) {
  const program = plainText(cert.program || 'Internship Programme');
  const role = plainText(cert.role || deriveRole(program));
  return `We are pleased to offer you an internship for the programme "${program}" (position: ${role}) at ${COMPANY_NAME}. Your internship is scheduled from ${formatLongDate(cert.start_date)} to ${formatLongDate(cert.end_date)}.\n\nDuring the internship you will work with our team, follow the firm's professional standards and confidentiality guidelines, and receive mentorship from senior team members. This offer is subject to satisfactory conduct and completion of the assigned internship responsibilities.`;
}

function buildValues(kind, cert = {}) {
  const issuedRaw = cert.issued_on || nowIso().slice(0, 10);
  const program = cert.program || 'Internship Programme';
  const role = cert.role || cert.position || deriveRole(program);
  const durationDays = cert.duration_days || calculateDurationDays(cert.start_date, cert.end_date);
  const duration = cert.duration || (durationDays ? `${durationDays} days` : '-');
  const values = {
    candidate_name: cert.candidate_name || 'Candidate',
    certificate_number: cert.certificate_number || '',
    reference_number: cert.reference_number || '',
    program,
    role,
    start_date: cert.start_date || '-',
    end_date: cert.end_date || '-',
    issued_on: issuedRaw,
    company_name: COMPANY_NAME,
    company_address: COMPANY_ADDRESS,
    email: cert.email || '',
    mobile: cert.mobile || '',
    status: cert.status || 'Active',
    duration,
    duration_days: durationDays,
    reporting_to: cert.reporting_to || 'Logeshwaran M',
    place: cert.place || 'Salem, Tamil Nadu',
    signatory_name: cert.signatory_name || 'Logeshwaran M',
    signatory_title: cert.signatory_title || 'Designated Partner, Authorised Signatory',
    start_date_long: formatLongDate(cert.start_date),
    end_date_long: formatLongDate(cert.end_date),
    issued_on_long: formatLongDate(issuedRaw),
    start_date_short: formatShortDate(cert.start_date),
    end_date_short: formatShortDate(cert.end_date),
    issued_on_short: formatShortDate(issuedRaw),
    certificate_content: cert.certificate_content || defaultCertificateContent(cert),
    offer_letter_content: cert.offer_letter_content || defaultOfferLetterContent(cert),
    today: nowIso().slice(0, 10)
  };
  return values;
}

function validateTemplateContent(content) {
  const text = String(content || '');
  if (!text.trim()) return { valid: false, error: 'Template content is empty. Upload a template containing placeholders, or reset to the default template.' };
  if (Buffer.byteLength(text, 'utf8') > 512 * 1024) return { valid: false, error: 'Template file must be 512 KB or smaller.' };
  const placeholders = Array.from(text.matchAll(/{{\s*([a-zA-Z0-9_]+)\s*}}/g)).map(m => m[1].toLowerCase());
  if (!placeholders.length) return { valid: false, error: 'Template must contain at least one placeholder such as {{candidate_name}} or {{reference_number}}.' };
  const known = placeholders.filter(p => PLACEHOLDERS.includes(p));
  if (!known.length) return { valid: false, error: 'Template has no recognised placeholders. Use placeholders such as {{candidate_name}}, {{certificate_number}} or {{reference_number}}.' };
  return { valid: true, placeholders: Array.from(new Set(known)) };
}

async function getStoredTemplate(kind) {
  if (!TEMPLATE_KINDS.includes(kind)) return null;
  try {
    const row = await db.get('SELECT * FROM document_templates WHERE template_key = ? LIMIT 1', [kind]);
    return row || null;
  } catch (err) {
    console.error(`[templates] could not load ${kind} template:`, err.message);
    return null;
  }
}

async function resolveTemplate(kind) {
  const row = await getStoredTemplate(kind);
  if (row && String(row.content || '').trim()) {
    const check = validateTemplateContent(row.content);
    if (check.valid) {
      return {
        kind,
        source: 'uploaded',
        content: row.content,
        isHtml: looksLikeHtml(row.content, row.file_name, row.file_mime),
        file_name: row.file_name || '',
        file_mime: row.file_mime || '',
        file_size: Number(row.file_size || 0),
        updated_at: row.updated_at || '',
        uploaded_by_name: row.uploaded_by_name || '',
        warning: ''
      };
    }
    console.error(`[templates] uploaded ${kind} template is invalid (${check.error}); falling back to default.`);
    return {
      kind,
      source: 'default',
      content: getDefaultTemplate(kind),
      isHtml: true,
      file_name: TEMPLATE_META[kind].defaultFileName,
      file_mime: 'text/html; charset=utf-8',
      file_size: 0,
      updated_at: '',
      uploaded_by_name: '',
      warning: `Uploaded ${kind.replace('_', ' ')} template is invalid (${check.error}) — the built-in default was used instead.`
    };
  }
  return {
    kind,
    source: 'default',
    content: getDefaultTemplate(kind),
    isHtml: true,
    file_name: TEMPLATE_META[kind].defaultFileName,
    file_mime: 'text/html; charset=utf-8',
    file_size: 0,
    updated_at: '',
    uploaded_by_name: '',
    warning: ''
  };
}

function wrapLines(page, lines, x, y, maxWidth, size, lineHeight, font) {
  let cy = y;
  for (const line of lines) {
    if (!line) { cy -= lineHeight * 0.65; continue; }
    const words = String(line).split(/\s+/).filter(Boolean);
    if (!words.length) { cy -= lineHeight * 0.65; continue; }
    let current = '';
    for (const word of words) {
      const next = current ? current + ' ' + word : word;
      if (current && next.length * size * 0.52 > maxWidth) {
        page.text(current, x, cy, size, font);
        cy -= lineHeight;
        current = word;
      } else current = next;
    }
    if (current) { page.text(current, x, cy, size, font); cy -= lineHeight; }
  }
  return cy;
}

function buildDocumentPdf(kind, renderedText, cert) {
  const isCert = kind === 'certificate';
  const width = isCert ? 841.89 : 595.28;
  const height = isCert ? 595.28 : 841.89;
  const page = createPage(width, height);
  if (isCert) {
    page.rect(28, 28, width - 56, height - 56, 2);
    page.rect(38, 38, width - 76, height - 76, 0.8);
  } else {
    page.line(56, height - 108, width - 56, height - 108, 1.2);
  }
  const headerY = height - 66;
  page.text(COMPANY_NAME, width / 2, headerY, 17, 'F2', 'center');
  page.text(COMPANY_ADDRESS, width / 2, headerY - 18, 8.5, 'F1', 'center');

  const rawLines = String(renderedText || '').split(/\r?\n/);
  let firstContent = true;
  const maxWidth = width - 128;
  const left = 64;
  let y = headerY - 58;
  const footerReserve = 78;
  const available = y - footerReserve;
  // Estimate wrapped line count to choose a readable font size that fits.
  let totalLines = 0;
  for (const line of rawLines) {
    if (!line.trim()) { totalLines += 0.65; continue; }
    totalLines += Math.max(1, Math.ceil((line.length * 11.5 * 0.52) / maxWidth));
  }
  const lineHeight = Math.max(12, Math.min(18, available / Math.max(totalLines, 1)));
  const fontSize = lineHeight >= 16 ? 11.5 : lineHeight >= 14 ? 10.5 : 9.5;

  for (const rawLine of rawLines) {
    const line = String(rawLine || '').trim();
    if (!line) { y -= lineHeight * 0.65; continue; }
    if (firstContent) {
      firstContent = false;
      if (line.length <= 70) {
        page.text(line, width / 2, y, 20, 'F2', 'center');
        y -= lineHeight + 8;
        continue;
      }
    }
    const words = line.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const next = current ? current + ' ' + word : word;
      if (current && next.length * fontSize * 0.52 > maxWidth) {
        if (y > footerReserve) page.text(current, left, y, fontSize, 'F1');
        y -= lineHeight;
        current = word;
      } else current = next;
    }
    if (current) {
      if (y > footerReserve) page.text(current, left, y, fontSize, 'F1');
      y -= lineHeight;
    }
  }

  page.line(left, 58, width - left, 58, 0.6);
  page.text(`Reference No: ${cert.reference_number || ''}   Certificate No: ${cert.certificate_number || ''}`, width / 2, 42, 8.5, 'F1', 'center');
  page.text('Luxonixstacks LLP · Internship records system', width / 2, 29, 7.5, 'F1', 'center');
  return buildPdf(page);
}

function buildDefaultDocumentPdf(kind, values) {
  return kind === 'certificate' ? makeCertificatePdf(values) : makeOfferLetterPdf(values);
}

async function generateDocument(kind, cert) {
  const resolved = await resolveTemplate(kind);
  const values = buildValues(kind, cert);
  if (resolved.source === 'default') {
    const buffer = buildDefaultDocumentPdf(kind, values);
    return { buffer, source: 'default', warning: resolved.warning || '', file_name: resolved.file_name };
  }
  let rendered = renderTemplateText(resolved.content, values, resolved.isHtml);
  if (!rendered || rendered.trim().length < 15) {
    console.error(`[templates] rendered ${kind} template was empty; falling back to default.`);
    const fallback = { kind, source: 'default', content: getDefaultTemplate(kind), isHtml: true, file_name: TEMPLATE_META[kind].defaultFileName, warning: `Uploaded ${kind.replace('_', ' ')} template produced empty output — the built-in default was used instead.` };
    const buffer = buildDefaultDocumentPdf(kind, values);
    return { buffer, source: 'default', warning: fallback.warning, file_name: fallback.file_name };
  }
  const buffer = buildDocumentPdf(kind, rendered, cert);
  return { buffer, source: resolved.source, warning: resolved.warning || '', file_name: resolved.file_name };
}

async function templateStatuses() {
  const rows = await db.all('SELECT * FROM document_templates ORDER BY template_key ASC').catch(() => []);
  const byKey = new Map(rows.map(r => [r.template_key, r]));
  return TEMPLATE_KINDS.map(kind => {
    const row = byKey.get(kind);
    const meta = TEMPLATE_META[kind];
    const check = row ? validateTemplateContent(row.content) : { valid: false, error: '' };
    const uploaded = Boolean(row && String(row.content || '').trim());
    return {
      key: kind,
      label: meta.label,
      description: meta.description,
      placeholders: PLACEHOLDERS,
      source: uploaded && check.valid ? 'uploaded' : 'default',
      uploaded,
      valid: uploaded ? check.valid : true,
      warning: uploaded && !check.valid ? `Stored template is invalid (${check.error}) and will fall back to the default.` : '',
      file_name: uploaded ? row.file_name || '' : meta.defaultFileName,
      file_mime: uploaded ? row.file_mime || '' : 'text/html; charset=utf-8',
      file_size: uploaded ? Number(row.file_size || 0) : 0,
      updated_at: uploaded ? row.updated_at || '' : '',
      uploaded_by_name: uploaded ? row.uploaded_by_name || '' : '',
      default_content: getDefaultTemplate(kind),
      stored_content: uploaded ? row.content || '' : ''
    };
  });
}

async function saveTemplate(kind, { content, fileName, mime, size, userId, userName }) {
  if (!TEMPLATE_KINDS.includes(kind)) throw new Error('Unknown template type.');
  const check = validateTemplateContent(content);
  if (!check.valid) { const err = new Error(check.error); err.status = 400; throw err; }
  const now = nowIso();
  const safeName = clean(fileName || TEMPLATE_META[kind].defaultFileName, 255);
  const safeMime = clean(mime || (looksLikeHtml(content, safeName, '') ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8'), 120);
  const existing = await db.get('SELECT id FROM document_templates WHERE template_key = ? LIMIT 1', [kind]);
  if (existing) {
    await db.run(
      'UPDATE document_templates SET content = ?, file_name = ?, file_mime = ?, file_size = ?, uploaded_by = ?, uploaded_by_name = ?, updated_at = ? WHERE template_key = ?',
      [String(content), safeName, safeMime, Number(size || Buffer.byteLength(String(content), 'utf8')), userId || null, clean(userName || '', 160), now, kind]
    );
  } else {
    await db.run(
      'INSERT INTO document_templates (template_key, content, file_name, file_mime, file_size, uploaded_by, uploaded_by_name, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [kind, String(content), safeName, safeMime, Number(size || Buffer.byteLength(String(content), 'utf8')), userId || null, clean(userName || '', 160), now, now]
    );
  }
  return getStoredTemplate(kind);
}

async function removeTemplate(kind) {
  if (!TEMPLATE_KINDS.includes(kind)) throw new Error('Unknown template type.');
  await db.run('DELETE FROM document_templates WHERE template_key = ?', [kind]);
}

module.exports = {
  TEMPLATE_KINDS,
  TEMPLATE_META,
  PLACEHOLDERS,
  COMPANY_NAME,
  COMPANY_ADDRESS,
  DEFAULT_TEMPLATES,
  getDefaultTemplate,
  escapeHtml,
  looksLikeHtml,
  renderTemplateText,
  validateTemplateContent,
  buildValues,
  getStoredTemplate,
  resolveTemplate,
  generateDocument,
  templateStatuses,
  saveTemplate,
  removeTemplate
};
