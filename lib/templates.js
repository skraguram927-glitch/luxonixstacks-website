'use strict';
const db = require('./db');
const { createPage, buildPdf } = require('./pdf');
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
  'email', 'mobile', 'status', 'certificate_content', 'offer_letter_content', 'today'
];

const COMPANY_NAME = 'Luxonixstacks LLP';
const COMPANY_ADDRESS = 'Mallur, Salem, Tamil Nadu 636203';

const DEFAULT_TEMPLATES = {
  certificate: `<h1>Internship Certificate</h1>
<p>This is to certify that</p>
<h2>{{candidate_name}}</h2>
<p>has successfully completed the internship programme</p>
<h2>{{program}}</h2>
<p>{{certificate_content}}</p>
<p>Internship period: {{start_date}} to {{end_date}}</p>
<p>Reference No: {{reference_number}} &nbsp; Certificate No: {{certificate_number}}</p>
<p>Issued on: {{issued_on}} &nbsp; Status: {{status}}</p>
<p>{{company_name}}<br>{{company_address}}</p>`,
  offer_letter: `<h1>Internship Offer Letter</h1>
<p>Date: {{issued_on}}</p>
<p>Reference No: {{reference_number}}<br>Certificate No: {{certificate_number}}</p>
<p>To,<br><strong>{{candidate_name}}</strong><br>Mobile: {{mobile}}<br>Email: {{email}}</p>
<p>Dear {{candidate_name}},</p>
<p>{{offer_letter_content}}</p>
<p>Reference Number: {{reference_number}}<br>Certificate Number: {{certificate_number}}<br>Issued on: {{issued_on}}</p>
<p>For {{company_name}}<br>Authorised Signatory<br>Managing Director<br>{{company_address}}</p>`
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

function defaultCertificateContent(cert) {
  return `This is to certify that ${cert.candidate_name || 'Intern'} has successfully completed the internship programme "${cert.program || 'Internship Programme'}" at ${COMPANY_NAME} from ${cert.start_date || '-'} to ${cert.end_date || '-'}.`;
}

function defaultOfferLetterContent(cert) {
  return `We are pleased to offer you an internship for the programme "${cert.program || 'Internship Programme'}" at ${COMPANY_NAME}. Your internship is scheduled from ${cert.start_date || '-'} to ${cert.end_date || '-'}.\n\nDuring the internship you will work with our team, follow the firm's professional standards and confidentiality guidelines, and receive mentorship from senior team members. This offer is subject to satisfactory conduct and completion of the assigned internship responsibilities.`;
}

function buildValues(kind, cert = {}) {
  const values = {
    candidate_name: cert.candidate_name || 'Candidate',
    certificate_number: cert.certificate_number || '',
    reference_number: cert.reference_number || '',
    program: cert.program || 'Internship Programme',
    start_date: cert.start_date || '-',
    end_date: cert.end_date || '-',
    issued_on: cert.issued_on || nowIso().slice(0, 10),
    company_name: COMPANY_NAME,
    company_address: COMPANY_ADDRESS,
    email: cert.email || '',
    mobile: cert.mobile || '',
    status: cert.status || 'Active',
    certificate_content: defaultCertificateContent(cert),
    offer_letter_content: defaultOfferLetterContent(cert),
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

async function generateDocument(kind, cert) {
  const resolved = await resolveTemplate(kind);
  const values = buildValues(kind, cert);
  let rendered = renderTemplateText(resolved.content, values, resolved.isHtml);
  if (!rendered || rendered.trim().length < 15) {
    console.error(`[templates] rendered ${kind} template was empty; falling back to default.`);
    const fallback = { kind, source: 'default', content: getDefaultTemplate(kind), isHtml: true, file_name: TEMPLATE_META[kind].defaultFileName, warning: `Uploaded ${kind.replace('_', ' ')} template produced empty output — the built-in default was used instead.` };
    rendered = renderTemplateText(fallback.content, values, true);
    const buffer = buildDocumentPdf(kind, rendered, cert);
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
