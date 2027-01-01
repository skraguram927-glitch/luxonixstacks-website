'use strict';
const crypto = require('crypto');
const config = require('../lib/config');
const db = require('../lib/db');
const storage = require('../lib/storage');
const mailer = require('../lib/mailer');
const sms = require('../lib/sms');
const certImport = require('../lib/cert-import');
const internship = require('../lib/internship');
const templates = require('../lib/templates');
const decisions = require('../lib/decisions');
const auth = require('../lib/auth');
const { getContent, setContentKey, merge } = require('../lib/content');
const { DEFAULT_CONTENT } = require('../lib/defaults');
const { readJson, readMultipart, sendJson, httpError } = require('../lib/http');
const { clean, isEmail, nowIso, sha256, reference, clampInt, formatBytes, toCsv, hashPassword, verifyPassword } = require('../lib/utils');
const { publicUser } = require('./auth');

const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'archived'];
const APP_STATUSES = ['new', 'shortlisted', 'interview', 'selected', 'rejected', 'on_hold'];
const CERT_STATUSES = ['Active', 'Suspended', 'Expired', 'Revoked'];
const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const CONTENT_KEYS = Object.keys(DEFAULT_CONTENT);

async function requireAdmin(req) {
  const user = await auth.currentUser(req);
  if (!user) throw httpError(401, 'Please sign in to continue.');
  if (user.role !== 'managing_director') throw httpError(403, 'Managing director access only.');
  return user;
}
function intParam(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw httpError(400, 'Invalid record id.');
  return n;
}
function isoOrEmpty(v) {
  const s = clean(v, 10);
  if (!s) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s + 'T00:00:00Z'))) throw httpError(400, 'Dates must use YYYY-MM-DD format.');
  return s;
}
function boolInt(v, fallback = 0) {
  if (v === true || v === 1 || v === '1' || v === 'true') return 1;
  if (v === false || v === 0 || v === '0' || v === 'false') return 0;
  return fallback;
}
function detectImage(file) {
  if (!file || !file.buffer || !file.buffer.length) return null;
  if (file.buffer.length > 2 * 1024 * 1024) throw httpError(413, 'Profile photo must be 2 MB or smaller.');
  const b = file.buffer;
  let ext = '';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ext = 'jpg';
  else if (b.length > 8 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ext = 'png';
  else if (b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') ext = 'webp';
  if (!ext) throw httpError(400, 'Profile photo must be a JPG, PNG or WebP image.');
  return { ext, mime: ext === 'jpg' ? 'image/jpeg' : `image/${ext}` };
}
const DOC_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.zip', '.png', '.jpg', '.jpeg', '.webp'];
function parsePdfUpload(file, label) {
  if (!file || !file.buffer || !file.buffer.length) return null;
  if (file.buffer.length > 15 * 1024 * 1024) throw httpError(413, `${label} must be 15 MB or smaller.`);
  const ext = (String(file.filename || '').match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase();
  if (ext !== '.pdf' || !file.buffer.slice(0, 1024).toString('latin1').includes('%PDF-')) throw httpError(400, `${label} must be a PDF file.`);
  return {
    filename: storage.safeFileName(file.filename || 'document.pdf'),
    mime: 'application/pdf',
    size: file.buffer.length,
    buffer: file.buffer
  };
}

function sanitizeContentValue(value, schema) {
  if (Array.isArray(schema)) {
    if (!Array.isArray(value)) return [];
    const template = schema[0];
    return value.slice(0, 30).map(item => sanitizeContentValue(item, template)).filter(item => item !== null);
  }
  if (schema && typeof schema === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return schema;
    const out = {};
    for (const key of Object.keys(schema)) out[key] = sanitizeContentValue(value[key], schema[key]);
    return out;
  }
  if (typeof schema === 'string') return clean(value, 5000);
  if (typeof schema === 'number') return Number.isFinite(Number(value)) ? Number(value) : schema;
  return value;
}


async function processDecision({ kind, table, record, body, user, req, res }) {
  const decision = decisions.normalizeDecision(body.decision);
  if (!decision) throw httpError(400, 'Decision must be Accept/Select or Reject.');
  const customMessage = body.message !== undefined ? clean(body.message, 5000) : String(record.reply_message || '');
  const explicitResend = boolInt(body.resend, 0) === 1;
  const decisionChanged = String(record.decision || '') !== decision;
  const alreadySent = String(record.decision || '') === decision && Number(record.reply_sent || 0) === 1;
  const shouldSend = decisionChanged || explicitResend || !record.decision;
  const now = nowIso();
  const targetStatus = kind === 'lead'
    ? (decision === 'accepted' ? 'won' : 'lost')
    : (decision === 'accepted' ? 'selected' : 'rejected');

  if (!shouldSend) {
    if (String(record.reply_message || '') !== customMessage) {
      await db.run(`UPDATE ${table} SET reply_message = ?, updated_at = ? WHERE id = ?`, [customMessage, now, record.id]);
    }
    const refreshed = await db.get(`SELECT * FROM ${table} WHERE id = ?`, [record.id]);
    return sendJson(res, 200, {
      ok: true, skipped: true, already_sent: alreadySent,
      decision, email_sent: alreadySent, email_status: alreadySent ? 'sent' : 'skipped',
      message: alreadySent
        ? 'Decision is unchanged and the email was already sent. Use Resend to send it again, or change the decision.'
        : 'Decision is unchanged and no new email was sent. Use Resend to try again, or change the decision.',
      [kind]: refreshed
    });
  }

  let sendResult = null;
  if (shouldSend) {
    sendResult = await decisions.sendDecisionEmail({ kind, record, decision, customMessage, userName: user.name });
  }
  const emailSent = Boolean(sendResult && sendResult.sent);
  const replySent = emailSent ? 1 : 0;
  const replyError = emailSent ? '' : ((sendResult && sendResult.error) || 'Email was not sent.');
  const replySentAt = emailSent ? now : '';
  await db.run(
    `UPDATE ${table} SET decision = ?, decision_at = ?, decided_by = ?, decided_by_name = ?, reply_sent = ?, reply_error = ?, reply_message = ?, reply_sent_at = ?, status = ?, updated_at = ? WHERE id = ?`,
    [decision, now, user.id, user.name, replySent, replyError, customMessage, replySentAt, targetStatus, now, record.id]
  );
  const refreshed = await db.get(`SELECT * FROM ${table} WHERE id = ?`, [record.id]);
  const decisionLabel = decision === 'accepted' ? (kind === 'lead' ? 'accepted' : 'selected') : 'rejected';
  const statusNote = emailSent ? `Decision marked as ${decisionLabel} and email sent to ${record.email}.`
    : sendResult && sendResult.status === 'outbox'
      ? `Decision marked as ${decisionLabel}. Email was saved to the outbox because mail delivery is not configured.`
      : `Decision marked as ${decisionLabel}, but the email could not be sent: ${replyError}`;
  await auth.logAudit(user, kind === 'lead' ? 'lead_decision' : 'application_decision', kind, record.id, {
    reference: record.reference, decision, status: targetStatus, email_sent: emailSent, email_status: sendResult ? sendResult.status : 'skipped', reply_error: replyError
  }, req);
  return sendJson(res, 200, {
    ok: true,
    decision,
    status: targetStatus,
    email_sent: emailSent,
    email_status: sendResult ? sendResult.status : 'skipped',
    email_error: replyError,
    message: statusNote,
    [kind]: refreshed
  });
}

async function handleAdmin(req, res, url) {
  const user = await requireAdmin(req);
  const parts = url.pathname.split('/').filter(Boolean); // api, admin, section, id, action
  const section = parts[2] || '';
  const id = parts[3] || '';
  const action = parts[4] || '';
  const method = req.method;
  const ip = auth.clientIp(req);

  // ------------------------------------------------------------------ overview
  if (section === 'overview' && method === 'GET') {
    const today = nowIso().slice(0, 10);
    const since30 = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10) + 'T00:00:00.000Z';
    const scalar = async (sql, params = []) => { const r = await db.get(sql, params); return Number(r && r.c ? r.c : 0); };
    const counts = {
      leads_total: await scalar('SELECT COUNT(*) AS c FROM leads'),
      leads_new: await scalar("SELECT COUNT(*) AS c FROM leads WHERE status = 'new'"),
      applications_total: await scalar('SELECT COUNT(*) AS c FROM applications'),
      applications_new: await scalar("SELECT COUNT(*) AS c FROM applications WHERE status = 'new'"),
      requests_pending: await scalar("SELECT COUNT(*) AS c FROM download_requests WHERE status = 'pending'"),
      documents_total: await scalar('SELECT COUNT(*) AS c FROM documents'),
      certificates_total: await scalar('SELECT COUNT(*) AS c FROM certificates'),
      internship_certificates_total: await scalar('SELECT COUNT(*) AS c FROM internship_certificates'),
      jobs_open: await scalar("SELECT COUNT(*) AS c FROM jobs WHERE status = 'open'"),
      visitors_total: await scalar('SELECT COUNT(*) AS c FROM visitors'),
      visitors_unique_30d: await scalar('SELECT COUNT(DISTINCT visitor_id) AS c FROM visitors WHERE created_at >= ?', [since30]),
      views_30d: await scalar('SELECT COUNT(*) AS c FROM visitors WHERE created_at >= ?', [since30]),
      views_today: await scalar('SELECT COUNT(*) AS c FROM visitors WHERE created_at >= ?', [today + 'T00:00:00.000Z']),
      unique_today: await scalar('SELECT COUNT(DISTINCT visitor_id) AS c FROM visitors WHERE created_at >= ?', [today + 'T00:00:00.000Z'])
    };
    const recentLeads = await db.all('SELECT id, reference, name, email, company, service, status, created_at FROM leads ORDER BY created_at DESC, id DESC LIMIT 5');
    const recentApplications = await db.all('SELECT id, reference, type, name, position, status, created_at FROM applications ORDER BY created_at DESC, id DESC LIMIT 5');
    const recentRequests = await db.all(
      `SELECT r.id, r.reference, r.requester_name, r.requester_email, r.status, r.created_at, d.title AS document_title
       FROM download_requests r LEFT JOIN documents d ON d.id = r.document_id ORDER BY r.created_at DESC, r.id DESC LIMIT 5`
    );
    const chartRows = await db.all(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS unique_visitors
       FROM visitors WHERE created_at >= ? GROUP BY substr(created_at, 1, 10) ORDER BY day ASC`,
      [new Date(Date.now() - 13 * 86400000).toISOString().slice(0, 10) + 'T00:00:00.000Z']
    );
    const byDay = new Map(chartRows.map(r => [r.day, { views: Number(r.views), unique: Number(r.unique_visitors) }]));
    const chart = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const item = byDay.get(day) || { views: 0, unique: 0 };
      chart.push({ day, views: item.views, unique: item.unique });
    }
    const mailRows = await db.all('SELECT status, COUNT(*) AS c FROM mails GROUP BY status');
    const mails = {};
    for (const row of mailRows) mails[row.status] = Number(row.c);
    return sendJson(res, 200, { ok: true, counts, recentLeads, recentApplications, recentRequests, chart, mails, user: publicUser(user) });
  }

  // ------------------------------------------------------------------ leads
  if (section === 'leads' && !id && method === 'GET') {
    const status = clean(url.searchParams.get('status') || 'all', 30);
    const q = clean(url.searchParams.get('q') || '', 100);
    const limit = clampInt(url.searchParams.get('limit'), 1, 500, 200);
    let sql = 'SELECT * FROM leads WHERE 1=1';
    const params = [];
    if (LEAD_STATUSES.includes(status)) { sql += ' AND status = ?'; params.push(status); }
    if (q) { sql += ' AND (name LIKE ? OR email LIKE ? OR company LIKE ? OR reference LIKE ? OR service LIKE ?)'; const like = `%${q}%`; params.push(like, like, like, like, like); }
    sql += ' ORDER BY created_at DESC, id DESC LIMIT ?'; params.push(limit);
    const rows = await db.all(sql, params);
    return sendJson(res, 200, { ok: true, leads: rows });
  }
  if (section === 'leads' && id && action === 'decision' && method === 'POST') {
    const leadId = intParam(id);
    const lead = await db.get('SELECT * FROM leads WHERE id = ?', [leadId]);
    if (!lead) throw httpError(404, 'Enquiry not found.');
    const body = await readJson(req, 32 * 1024);
    return processDecision({ kind: 'lead', table: 'leads', record: lead, body, user, req, res });
  }
  if (section === 'leads' && id && !action) {
    const leadId = intParam(id);
    const lead = await db.get('SELECT * FROM leads WHERE id = ?', [leadId]);
    if (!lead) throw httpError(404, 'Enquiry not found.');
    if (method === 'PATCH') {
      const body = await readJson(req);
      const status = body.status !== undefined ? clean(body.status, 30) : lead.status;
      const notes = body.notes !== undefined ? clean(body.notes, 5000) : lead.notes;
      if (!LEAD_STATUSES.includes(status)) throw httpError(400, 'Invalid lead status.');
      await db.run('UPDATE leads SET status = ?, notes = ?, updated_at = ? WHERE id = ?', [status, notes, nowIso(), leadId]);
      await auth.logAudit(user, 'lead_update', 'lead', leadId, { status, reference: lead.reference }, req);
      return sendJson(res, 200, { ok: true, lead: await db.get('SELECT * FROM leads WHERE id = ?', [leadId]) });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM leads WHERE id = ?', [leadId]);
      await auth.logAudit(user, 'lead_delete', 'lead', leadId, { reference: lead.reference }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ applications
  if (section === 'applications' && !id && method === 'GET') {
    const status = clean(url.searchParams.get('status') || 'all', 30);
    const type = clean(url.searchParams.get('type') || 'all', 30);
    const q = clean(url.searchParams.get('q') || '', 100);
    let sql = 'SELECT * FROM applications WHERE 1=1';
    const params = [];
    if (APP_STATUSES.includes(status)) { sql += ' AND status = ?'; params.push(status); }
    if (['job', 'internship'].includes(type)) { sql += ' AND type = ?'; params.push(type); }
    if (q) { sql += ' AND (name LIKE ? OR email LIKE ? OR position LIKE ? OR reference LIKE ?)'; const like = `%${q}%`; params.push(like, like, like, like); }
    sql += ' ORDER BY created_at DESC, id DESC LIMIT 300';
    return sendJson(res, 200, { ok: true, applications: await db.all(sql, params) });
  }
  if (section === 'applications' && id && action === 'resume' && method === 'GET') {
    const app = await db.get('SELECT * FROM applications WHERE id = ?', [intParam(id)]);
    if (!app || !app.resume_key) throw httpError(404, 'Resume not found.');
    const buffer = await storage.get(app.resume_key);
    const fileName = storage.safeFileName(app.resume_name || 'resume.pdf');
    res.writeHead(200, {
      'Content-Type': app.resume_mime || storage.mimeFor(fileName),
      'Content-Length': buffer.length,
      'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Cache-Control': 'private, no-store'
    });
    return res.end(buffer);
  }
  if (section === 'applications' && id && action === 'decision' && method === 'POST') {
    const appId = intParam(id);
    const app = await db.get('SELECT * FROM applications WHERE id = ?', [appId]);
    if (!app) throw httpError(404, 'Application not found.');
    const body = await readJson(req, 32 * 1024);
    return processDecision({ kind: 'application', table: 'applications', record: app, body, user, req, res });
  }
  if (section === 'applications' && id && !action) {
    const appId = intParam(id);
    const app = await db.get('SELECT * FROM applications WHERE id = ?', [appId]);
    if (!app) throw httpError(404, 'Application not found.');
    if (method === 'PATCH') {
      const body = await readJson(req);
      const status = body.status !== undefined ? clean(body.status, 30) : app.status;
      const notes = body.notes !== undefined ? clean(body.notes, 5000) : app.notes;
      if (!APP_STATUSES.includes(status)) throw httpError(400, 'Invalid application status.');
      await db.run('UPDATE applications SET status = ?, notes = ?, updated_at = ? WHERE id = ?', [status, notes, nowIso(), appId]);
      await auth.logAudit(user, 'application_update', 'application', appId, { status, reference: app.reference }, req);
      return sendJson(res, 200, { ok: true, application: await db.get('SELECT * FROM applications WHERE id = ?', [appId]) });
    }
    if (method === 'DELETE') {
      if (app.resume_key) await storage.remove(app.resume_key).catch(() => {});
      await db.run('DELETE FROM applications WHERE id = ?', [appId]);
      await auth.logAudit(user, 'application_delete', 'application', appId, { reference: app.reference }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ visitors
  if (section === 'visitors' && method === 'GET') {
    const days = clampInt(url.searchParams.get('days'), 1, 365, 30);
    const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10) + 'T00:00:00.000Z';
    const totals = await db.get('SELECT COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS unique_visitors FROM visitors WHERE created_at >= ?', [since]);
    const chartRows = await db.all(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS unique_visitors
       FROM visitors WHERE created_at >= ? GROUP BY substr(created_at, 1, 10) ORDER BY day ASC`, [since]
    );
    const byDay = new Map(chartRows.map(r => [r.day, { views: Number(r.views), unique: Number(r.unique_visitors) }]));
    const chart = [];
    for (let i = days - 1; i >= 0; i--) {
      const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const item = byDay.get(day) || { views: 0, unique: 0 };
      chart.push({ day, views: item.views, unique: item.unique });
    }
    const pages = await db.all(
      `SELECT path, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS unique_visitors FROM visitors
       WHERE created_at >= ? GROUP BY path ORDER BY views DESC LIMIT 12`, [since]
    );
    const recent = await db.all('SELECT id, visitor_id, path, referrer, ip, user_agent, created_at FROM visitors ORDER BY created_at DESC, id DESC LIMIT 100');
    return sendJson(res, 200, {
      ok: true, days,
      totals: { views: Number(totals.views || 0), unique: Number(totals.unique_visitors || 0) },
      chart, pages, recent
    });
  }

  // ------------------------------------------------------------------ jobs
  if (section === 'jobs' && !id) {
    if (method === 'GET') return sendJson(res, 200, { ok: true, jobs: await db.all('SELECT * FROM jobs ORDER BY id DESC') });
    if (method === 'POST') {
      const body = await readJson(req);
      const title = clean(body.title, 200);
      const type = clean(body.type, 40) || 'Full-time';
      const department = clean(body.department, 120);
      const location = clean(body.location, 160) || 'Salem, Tamil Nadu';
      const description = clean(body.description, 5000);
      const status = body.status === 'closed' ? 'closed' : 'open';
      if (title.length < 2) throw httpError(400, 'Job title is required.');
      if (!JOB_TYPES.includes(type)) throw httpError(400, 'Invalid job type.');
      const now = nowIso();
      const r = await db.run('INSERT INTO jobs (title, type, department, location, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [title, type, department, location, description, status, now, now]);
      await auth.logAudit(user, 'job_create', 'job', r.lastInsertRowid, { title }, req);
      return sendJson(res, 201, { ok: true, job: await db.get('SELECT * FROM jobs WHERE id = ?', [r.lastInsertRowid]) });
    }
  }
  if (section === 'jobs' && id && !action) {
    const jobId = intParam(id);
    const job = await db.get('SELECT * FROM jobs WHERE id = ?', [jobId]);
    if (!job) throw httpError(404, 'Opening not found.');
    if (method === 'PUT') {
      const body = await readJson(req);
      const title = body.title !== undefined ? clean(body.title, 200) : job.title;
      const type = body.type !== undefined ? clean(body.type, 40) : job.type;
      const department = body.department !== undefined ? clean(body.department, 120) : job.department;
      const location = body.location !== undefined ? clean(body.location, 160) : job.location;
      const description = body.description !== undefined ? clean(body.description, 5000) : job.description;
      const status = body.status !== undefined ? (body.status === 'closed' ? 'closed' : 'open') : job.status;
      if (title.length < 2) throw httpError(400, 'Job title is required.');
      if (!JOB_TYPES.includes(type)) throw httpError(400, 'Invalid job type.');
      await db.run('UPDATE jobs SET title = ?, type = ?, department = ?, location = ?, description = ?, status = ?, updated_at = ? WHERE id = ?', [title, type, department, location, description, status, nowIso(), jobId]);
      await auth.logAudit(user, 'job_update', 'job', jobId, { title, status }, req);
      return sendJson(res, 200, { ok: true, job: await db.get('SELECT * FROM jobs WHERE id = ?', [jobId]) });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM jobs WHERE id = ?', [jobId]);
      await auth.logAudit(user, 'job_delete', 'job', jobId, { title: job.title }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ internship certificates
  if (section === 'internship-certificates' && !id) {
    if (method === 'GET') {
      const rows = await db.all('SELECT * FROM internship_certificates ORDER BY id DESC');
      return sendJson(res, 200, { ok: true, certificates: rows.map(c => internship.decorateCertificate(c)) });
    }
    if (method === 'POST') {
      let fields = {};
      let files = [];
      if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
        const parsed = await readMultipart(req, 32 * 1024 * 1024);
        fields = parsed.fields;
        files = parsed.files;
      } else fields = await readJson(req);
      const candidate = clean(fields.candidate_name, 160);
      if (candidate.length < 2) throw httpError(400, 'Candidate name is required.');
      const mobile = sms.normalizeMobile(fields.mobile);
      if (!mobile) throw httpError(400, 'Enter a valid 10-digit Indian mobile number.');
      const email = clean(fields.email, 190).toLowerCase();
      if (!isEmail(email)) throw httpError(400, 'Enter a valid registered email address.');
      const program = clean(fields.program, 220);
      if (program.length < 3) throw httpError(400, 'Internship / programme name is required.');
      let number = clean(fields.certificate_number, 80).toUpperCase().replace(/\s+/g, '-');
      if (!number) {
        const year = new Date().getFullYear();
        let seq = Number((await db.get('SELECT COUNT(*) AS c FROM internship_certificates')).c) + 1;
        number = `LXS-INT-${year}-${String(seq).padStart(4, '0')}`;
        while (await db.get('SELECT id FROM internship_certificates WHERE upper(certificate_number) = ?', [number])) {
          seq += 1;
          number = `LXS-INT-${year}-${String(seq).padStart(4, '0')}`;
        }
      }
      if (!/^[A-Z0-9][A-Z0-9-]{3,79}$/.test(number)) throw httpError(400, 'Certificate number must use 4–80 letters, numbers or hyphens.');
      const dup = await db.get('SELECT id FROM internship_certificates WHERE upper(certificate_number) = ?', [number]);
      if (dup) throw httpError(409, 'That certificate number already exists.');
      let refNumber = internship.normalizeReference(fields.reference_number || fields.referenceNumber || '');
      if (!refNumber) refNumber = await internship.nextReferenceNumber();
      if (!/^[A-Z0-9][A-Z0-9-]{3,79}$/.test(refNumber)) throw httpError(400, 'Reference number must use 4–80 letters, numbers or hyphens.');
      if (await internship.referenceExists(refNumber)) throw httpError(409, 'That reference number already exists.');
      const certFile = parsePdfUpload(files.find(f => f.field === 'certificate_file'), 'Certificate PDF');
      const offerFile = parsePdfUpload(files.find(f => f.field === 'offer_letter_file'), 'Offer letter PDF');
      const status = clean(fields.status, 40) || 'Active';
      const now = nowIso();
      const storedKeys = [];
      let certKey = '', certName = '', certMime = '', certSize = 0;
      let offerKey = '', offerName = '', offerMime = '', offerSize = 0;
      try {
        if (certFile) {
          certKey = `internship-certificates/${refNumber}/certificate-${Date.now()}.pdf`;
          await storage.put(certKey, certFile.buffer, certFile.mime);
          storedKeys.push(certKey);
          certName = certFile.filename; certMime = certFile.mime; certSize = certFile.size;
        }
        if (offerFile) {
          offerKey = `internship-certificates/${refNumber}/offer-letter-${Date.now()}.pdf`;
          await storage.put(offerKey, offerFile.buffer, offerFile.mime);
          storedKeys.push(offerKey);
          offerName = offerFile.filename; offerMime = offerFile.mime; offerSize = offerFile.size;
        }
        const r = await db.run(
          'INSERT INTO internship_certificates (certificate_number, reference_number, candidate_name, mobile, email, program, start_date, end_date, issued_on, status, notes, certificate_file_key, certificate_file_name, certificate_file_mime, certificate_file_size, offer_letter_file_key, offer_letter_file_name, offer_letter_file_mime, offer_letter_file_size, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [number, refNumber, candidate, mobile, email, program, isoOrEmpty(fields.start_date), isoOrEmpty(fields.end_date), isoOrEmpty(fields.issued_on) || now.slice(0, 10), status, clean(fields.notes, 2000), certKey, certName, certMime, certSize, offerKey, offerName, offerMime, offerSize, user.id, now, now]
        );
        await auth.logAudit(user, 'internship_certificate_create', 'internship_certificate', r.lastInsertRowid, { number, reference_number: refNumber, candidate }, req);
        const created = await db.get('SELECT * FROM internship_certificates WHERE id = ?', [r.lastInsertRowid]);
        return sendJson(res, 201, { ok: true, certificate: internship.decorateCertificate(created) });
      } catch (err) {
        for (const key of storedKeys) await storage.remove(key).catch(() => {});
        throw err;
      }
    }
  }
  if (section === 'internship-certificates' && id === 'import' && method === 'POST') {
    const parsed = await readMultipart(req, 8 * 1024 * 1024);
    const file = parsed.files.find(f => f.field === 'file' && f.buffer && f.buffer.length);
    if (!file) throw httpError(400, 'Please choose a CSV or Excel file to import.');
    if (file.buffer.length > 5 * 1024 * 1024) throw httpError(413, 'Import file must be 5 MB or smaller.');
    const result = await certImport.importFile(file.filename, file.buffer, user.id);
    await auth.logAudit(user, 'internship_certificate_import', 'internship_certificate', file.filename, result, req);
    return sendJson(res, 200, result);
  }
  if (section === 'internship-certificates' && id === 'template' && method === 'GET') {
    const csv = 'certificate_number,reference_number,candidate_name,mobile,email,program,start_date,end_date,issued_on,status,notes\nLXS-INT-2026-0100,,Sample Candidate,9342320225,sample.candidate@example.com,Full Stack Web Development Internship,2026-06-01,2026-11-30,2026-12-05,Active,Sample row\n';
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="internship-certificates-template.csv"', 'Content-Length': Buffer.byteLength(csv), 'Cache-Control': 'no-store' });
    return res.end(csv);
  }
  if (section === 'internship-certificates' && id && action === 'approval' && method === 'POST') {
    const certId = intParam(id);
    const cert = await db.get('SELECT * FROM internship_certificates WHERE id = ?', [certId]);
    if (!cert) throw httpError(404, 'Internship certificate not found.');
    const body = await readJson(req, 8 * 1024);
    const rawDecision = clean(body.decision || body.action || '', 30).toLowerCase();
    let decision = '';
    if (['approve', 'approved'].includes(rawDecision)) decision = 'approve';
    else if (['reject', 'rejected'].includes(rawDecision)) decision = 'reject';
    else if (['revoke', 'revoked', 'pending', 'reset'].includes(rawDecision)) decision = 'revoke';
    else throw httpError(400, 'Choose approve, reject or revoke.');
    const now = nowIso();
    if (decision === 'approve') {
      await db.run(
        'UPDATE internship_certificates SET approval_status = ?, approved_at = ?, approved_by = ?, approved_by_name = ?, updated_at = ? WHERE id = ?',
        ['approved', now, user.id, user.name || user.username || '', now, certId]
      );
    } else if (decision === 'reject') {
      await db.run(
        "UPDATE internship_certificates SET approval_status = ?, approved_at = '', approved_by = NULL, approved_by_name = '', updated_at = ? WHERE id = ?",
        ['rejected', now, certId]
      );
    } else {
      await db.run(
        "UPDATE internship_certificates SET approval_status = ?, approved_at = '', approved_by = NULL, approved_by_name = '', updated_at = ? WHERE id = ?",
        ['pending', now, certId]
      );
    }
    const updated = await db.get('SELECT * FROM internship_certificates WHERE id = ?', [certId]);
    await auth.logAudit(user, `internship_certificate_${decision}`, 'internship_certificate', certId, {
      number: updated.certificate_number, reference_number: updated.reference_number, approval_status: updated.approval_status
    }, req);
    return sendJson(res, 200, { ok: true, decision, certificate: internship.decorateCertificate(updated) });
  }
  if (section === 'internship-certificates' && id && (action === 'certificate' || action === 'offer-letter') && method === 'GET') {
    const certId = intParam(id);
    const cert = await db.get('SELECT * FROM internship_certificates WHERE id = ?', [certId]);
    if (!cert) throw httpError(404, 'Internship certificate not found.');
    const doc = action === 'offer-letter' ? await internship.offerLetterDocument(cert) : await internship.certificateDocument(cert);
    const fileName = storage.safeFileName(doc.fileName);
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Length': doc.buffer.length,
      'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    return res.end(doc.buffer);
  }
  if (section === 'internship-certificates' && id && !action) {
    const certId = intParam(id);
    const cert = await db.get('SELECT * FROM internship_certificates WHERE id = ?', [certId]);
    if (!cert) throw httpError(404, 'Internship certificate not found.');
    if (method === 'PUT') {
      let fields = {};
      let files = [];
      if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
        const parsed = await readMultipart(req, 32 * 1024 * 1024);
        fields = parsed.fields;
        files = parsed.files;
      } else fields = await readJson(req);
      const candidate = fields.candidate_name !== undefined ? clean(fields.candidate_name, 160) : cert.candidate_name;
      if (candidate.length < 2) throw httpError(400, 'Candidate name is required.');
      const mobile = fields.mobile !== undefined ? sms.normalizeMobile(fields.mobile) : cert.mobile;
      if (!mobile) throw httpError(400, 'Enter a valid 10-digit Indian mobile number.');
      const email = fields.email !== undefined ? clean(fields.email, 190).toLowerCase() : String(cert.email || '').toLowerCase();
      if (!isEmail(email)) throw httpError(400, 'Enter a valid registered email address.');
      const program = fields.program !== undefined ? clean(fields.program, 220) : cert.program;
      if (program.length < 3) throw httpError(400, 'Internship / programme name is required.');
      let number = fields.certificate_number !== undefined ? clean(fields.certificate_number, 80).toUpperCase().replace(/\s+/g, '-') : cert.certificate_number;
      if (!/^[A-Z0-9][A-Z0-9-]{3,79}$/.test(number)) throw httpError(400, 'Certificate number must use 4–80 letters, numbers or hyphens.');
      const dup = await db.get('SELECT id FROM internship_certificates WHERE upper(certificate_number) = ? AND id <> ?', [number, certId]);
      if (dup) throw httpError(409, 'That certificate number already exists.');
      let refNumber = fields.reference_number !== undefined ? internship.normalizeReference(fields.reference_number) : String(cert.reference_number || '');
      if (!refNumber) refNumber = await internship.nextReferenceNumber();
      if (!/^[A-Z0-9][A-Z0-9-]{3,79}$/.test(refNumber)) throw httpError(400, 'Reference number must use 4–80 letters, numbers or hyphens.');
      if (await internship.referenceExists(refNumber, certId)) throw httpError(409, 'That reference number already exists.');
      const status = fields.status !== undefined ? clean(fields.status, 40) : cert.status;
      const certFile = parsePdfUpload(files.find(f => f.field === 'certificate_file'), 'Certificate PDF');
      const offerFile = parsePdfUpload(files.find(f => f.field === 'offer_letter_file'), 'Offer letter PDF');
      const removeCert = boolInt(fields.remove_certificate_file, 0) === 1;
      const removeOffer = boolInt(fields.remove_offer_letter_file, 0) === 1;
      let certKey = cert.certificate_file_key || '', certName = cert.certificate_file_name || '', certMime = cert.certificate_file_mime || '', certSize = Number(cert.certificate_file_size || 0);
      let offerKey = cert.offer_letter_file_key || '', offerName = cert.offer_letter_file_name || '', offerMime = cert.offer_letter_file_mime || '', offerSize = Number(cert.offer_letter_file_size || 0);
      const oldCertKey = certKey, oldOfferKey = offerKey;
      const newKeys = [];
      if (removeCert) { certKey = ''; certName = ''; certMime = ''; certSize = 0; }
      if (removeOffer) { offerKey = ''; offerName = ''; offerMime = ''; offerSize = 0; }
      if (certFile) {
        certKey = `internship-certificates/${refNumber}/certificate-${Date.now()}.pdf`;
        await storage.put(certKey, certFile.buffer, certFile.mime);
        newKeys.push(certKey);
        certName = certFile.filename; certMime = certFile.mime; certSize = certFile.size;
      }
      if (offerFile) {
        offerKey = `internship-certificates/${refNumber}/offer-letter-${Date.now()}.pdf`;
        await storage.put(offerKey, offerFile.buffer, offerFile.mime);
        newKeys.push(offerKey);
        offerName = offerFile.filename; offerMime = offerFile.mime; offerSize = offerFile.size;
      }
      const now = nowIso();
      try {
        await db.run(
          'UPDATE internship_certificates SET certificate_number = ?, reference_number = ?, candidate_name = ?, mobile = ?, email = ?, program = ?, start_date = ?, end_date = ?, issued_on = ?, status = ?, notes = ?, certificate_file_key = ?, certificate_file_name = ?, certificate_file_mime = ?, certificate_file_size = ?, offer_letter_file_key = ?, offer_letter_file_name = ?, offer_letter_file_mime = ?, offer_letter_file_size = ?, updated_at = ? WHERE id = ?',
          [number, refNumber, candidate, mobile, email, program, fields.start_date !== undefined ? isoOrEmpty(fields.start_date) : cert.start_date, fields.end_date !== undefined ? isoOrEmpty(fields.end_date) : cert.end_date, fields.issued_on !== undefined ? isoOrEmpty(fields.issued_on) : cert.issued_on, status, fields.notes !== undefined ? clean(fields.notes, 2000) : cert.notes, certKey, certName, certMime, certSize, offerKey, offerName, offerMime, offerSize, now, certId]
        );
      } catch (err) {
        for (const key of newKeys) await storage.remove(key).catch(() => {});
        throw err;
      }
      if (oldCertKey && oldCertKey !== certKey) await storage.remove(oldCertKey).catch(() => {});
      if (oldOfferKey && oldOfferKey !== offerKey) await storage.remove(oldOfferKey).catch(() => {});
      await auth.logAudit(user, 'internship_certificate_update', 'internship_certificate', certId, { number, reference_number: refNumber, status, certificate_file: !!certFile || removeCert, offer_letter_file: !!offerFile || removeOffer }, req);
      const updated = await db.get('SELECT * FROM internship_certificates WHERE id = ?', [certId]);
      return sendJson(res, 200, { ok: true, certificate: internship.decorateCertificate(updated) });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM internship_otps WHERE certificate_id = ?', [certId]);
      await db.run('DELETE FROM internship_download_tokens WHERE certificate_id = ?', [certId]);
      await db.run('DELETE FROM internship_certificates WHERE id = ?', [certId]);
      if (cert.certificate_file_key) await storage.remove(cert.certificate_file_key).catch(() => {});
      if (cert.offer_letter_file_key) await storage.remove(cert.offer_letter_file_key).catch(() => {});
      await auth.logAudit(user, 'internship_certificate_delete', 'internship_certificate', certId, { number: cert.certificate_number, reference_number: cert.reference_number }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ document templates
  if (section === 'templates' && !id && method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      templates: await templates.templateStatuses(),
      company_name: templates.COMPANY_NAME,
      company_address: templates.COMPANY_ADDRESS
    });
  }
  if (section === 'templates' && id && action === 'preview' && method === 'GET') {
    const key = clean(id, 60).toLowerCase();
    if (!templates.TEMPLATE_KINDS.includes(key)) throw httpError(404, 'Template not found.');
    const sample = {
      candidate_name: 'Sample Candidate', certificate_number: 'LXS-INT-2026-0100', reference_number: 'LSISR2026001',
      program: 'Full Stack Web Development Internship', start_date: '2026-06-01', end_date: '2026-11-30',
      issued_on: nowIso().slice(0, 10), status: 'Active', email: 'sample.candidate@example.com', mobile: '9342320225'
    };
    if (String(url.searchParams.get('format') || '').toLowerCase() === 'text') {
      const resolved = await templates.resolveTemplate(key);
      const rendered = templates.renderTemplateText(resolved.content, templates.buildValues(key, sample), resolved.isHtml);
      return sendJson(res, 200, { ok: true, key, source: resolved.source, warning: resolved.warning || '', rendered_text: rendered });
    }
    const generated = await templates.generateDocument(key, sample);
    const fileName = storage.safeFileName(`sample-${key.replace('_', '-')}-${generated.source}.pdf`);
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Length': generated.buffer.length,
      'Content-Disposition': `inline; filename="${fileName}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    return res.end(generated.buffer);
  }
  if (section === 'templates' && id && !action && (method === 'POST' || method === 'PUT')) {
    const key = clean(id, 60).toLowerCase();
    if (!templates.TEMPLATE_KINDS.includes(key)) throw httpError(404, 'Template not found.');
    let content = '';
    let fileName = '';
    let mime = '';
    let size = 0;
    if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
      const parsed = await readMultipart(req, 1024 * 1024);
      const file = parsed.files.find(f => f.field === 'file' && f.buffer && f.buffer.length) || parsed.files.find(f => f.buffer && f.buffer.length);
      if (!file) throw httpError(400, 'Please choose an HTML, HTM or TXT template file to upload.');
      if (file.buffer.length > 512 * 1024) throw httpError(413, 'Template file must be 512 KB or smaller.');
      const ext = (String(file.filename || '').match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase();
      if (!['.html', '.htm', '.txt'].includes(ext)) throw httpError(400, 'Template must be an HTML, HTM or TXT file.');
      content = file.buffer.toString('utf8');
      fileName = storage.safeFileName(file.filename || templates.TEMPLATE_META[key].defaultFileName);
      mime = file.contentType || (ext === '.txt' ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8');
      size = file.buffer.length;
    } else {
      const body = await readJson(req, 1024 * 1024);
      content = String(body.content || '');
      fileName = storage.safeFileName(body.file_name || templates.TEMPLATE_META[key].defaultFileName);
      mime = clean(body.file_mime || (templates.looksLikeHtml(content, fileName, '') ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8'), 120);
      size = Buffer.byteLength(content, 'utf8');
    }
    const check = templates.validateTemplateContent(content);
    if (!check.valid) throw httpError(400, check.error);
    await templates.saveTemplate(key, { content, fileName, mime, size, userId: user.id, userName: user.name });
    await auth.logAudit(user, 'template_upload', 'document_template', key, { file_name: fileName, size, placeholders: check.placeholders }, req);
    const statuses = await templates.templateStatuses();
    return sendJson(res, 200, {
      ok: true,
      message: `${templates.TEMPLATE_META[key].label} uploaded. New ${key === 'certificate' ? 'certificate' : 'offer letter'} PDFs will use this template.`,
      template: statuses.find(t => t.key === key)
    });
  }
  if (section === 'templates' && id && action === 'reset' && method === 'POST') {
    const key = clean(id, 60).toLowerCase();
    if (!templates.TEMPLATE_KINDS.includes(key)) throw httpError(404, 'Template not found.');
    await templates.removeTemplate(key);
    await auth.logAudit(user, 'template_reset', 'document_template', key, {}, req);
    const statuses = await templates.templateStatuses();
    return sendJson(res, 200, { ok: true, message: `${templates.TEMPLATE_META[key].label} reset to the built-in default.`, template: statuses.find(t => t.key === key) });
  }
  if (section === 'templates' && id && !action && method === 'DELETE') {
    const key = clean(id, 60).toLowerCase();
    if (!templates.TEMPLATE_KINDS.includes(key)) throw httpError(404, 'Template not found.');
    await templates.removeTemplate(key);
    await auth.logAudit(user, 'template_remove', 'document_template', key, {}, req);
    const statuses = await templates.templateStatuses();
    return sendJson(res, 200, { ok: true, message: `${templates.TEMPLATE_META[key].label} removed. The built-in default will be used.`, template: statuses.find(t => t.key === key) });
  }

  // ------------------------------------------------------------------ products (software & hardware)
  if (section === 'products' && !id) {
    if (method === 'GET') return sendJson(res, 200, { ok: true, products: await db.all('SELECT * FROM products ORDER BY type ASC, sort_order ASC, id ASC') });
    if (method === 'POST') {
      const body = await readJson(req);
      const type = body.type === 'hardware' ? 'hardware' : 'software';
      const name = clean(body.name, 200);
      if (name.length < 2) throw httpError(400, 'Product name is required.');
      const priceAmount = Number(body.price_amount || 0);
      if (!Number.isFinite(priceAmount) || priceAmount < 0) throw httpError(400, 'Price must be a valid number.');
      const status = body.status === 'archived' ? 'archived' : 'active';
      const now = nowIso();
      const r = await db.run(
        'INSERT INTO products (type, name, description, price_label, price_amount, features, availability, status, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [type, name, clean(body.description, 3000), clean(body.price_label, 80), priceAmount, clean(body.features, 1000), clean(body.availability, 80) || (type === 'software' ? 'Available' : 'Available on order'), status, clampInt(body.sort_order, 0, 999, 0), now, now]
      );
      await auth.logAudit(user, 'product_create', 'product', r.lastInsertRowid, { type, name, priceAmount }, req);
      return sendJson(res, 201, { ok: true, product: await db.get('SELECT * FROM products WHERE id = ?', [r.lastInsertRowid]) });
    }
  }
  if (section === 'products' && id && !action) {
    const productId = intParam(id);
    const product = await db.get('SELECT * FROM products WHERE id = ?', [productId]);
    if (!product) throw httpError(404, 'Product not found.');
    if (method === 'PUT') {
      const body = await readJson(req);
      const type = body.type !== undefined ? (body.type === 'hardware' ? 'hardware' : 'software') : product.type;
      const name = body.name !== undefined ? clean(body.name, 200) : product.name;
      if (name.length < 2) throw httpError(400, 'Product name is required.');
      const priceAmount = body.price_amount !== undefined ? Number(body.price_amount) : Number(product.price_amount);
      if (!Number.isFinite(priceAmount) || priceAmount < 0) throw httpError(400, 'Price must be a valid number.');
      const status = body.status !== undefined ? (body.status === 'archived' ? 'archived' : 'active') : product.status;
      await db.run(
        'UPDATE products SET type = ?, name = ?, description = ?, price_label = ?, price_amount = ?, features = ?, availability = ?, status = ?, sort_order = ?, updated_at = ? WHERE id = ?',
        [type, name, body.description !== undefined ? clean(body.description, 3000) : product.description, body.price_label !== undefined ? clean(body.price_label, 80) : product.price_label, priceAmount, body.features !== undefined ? clean(body.features, 1000) : product.features, body.availability !== undefined ? clean(body.availability, 80) : product.availability, status, body.sort_order !== undefined ? clampInt(body.sort_order, 0, 999, 0) : product.sort_order, nowIso(), productId]
      );
      await auth.logAudit(user, 'product_update', 'product', productId, { name, priceAmount }, req);
      return sendJson(res, 200, { ok: true, product: await db.get('SELECT * FROM products WHERE id = ?', [productId]) });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM products WHERE id = ?', [productId]);
      await auth.logAudit(user, 'product_delete', 'product', productId, { name: product.name }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ projects
  if (section === 'projects' && !id) {
    if (method === 'GET') return sendJson(res, 200, { ok: true, projects: await db.all('SELECT * FROM projects ORDER BY sort_order ASC, id ASC') });
    if (method === 'POST') {
      let fields = {}; let image = null;
      if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
        const parsed = await readMultipart(req, 5 * 1024 * 1024);
        fields = parsed.fields;
        const file = parsed.files.find(f => f.field === 'image' && f.buffer && f.buffer.length);
        if (file) image = { file, info: detectImage(file) };
      } else fields = await readJson(req);
      const title = clean(fields.title, 200);
      if (title.length < 2) throw httpError(400, 'Project title is required.');
      const now = nowIso();
      let imageKey = '';
      const r = await db.run('INSERT INTO projects (title, description, location, image_key, status, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [title, clean(fields.description, 5000), clean(fields.location, 160), '', fields.status === 'archived' ? 'archived' : 'active', clampInt(fields.sort_order, 0, 999, 0), now, now]);
      if (image) {
        imageKey = `projects/${r.lastInsertRowid}-${Date.now()}.${image.info.ext}`;
        await storage.put(imageKey, image.file.buffer, image.info.mime);
        await db.run('UPDATE projects SET image_key = ? WHERE id = ?', [imageKey, r.lastInsertRowid]);
      }
      await auth.logAudit(user, 'project_create', 'project', r.lastInsertRowid, { title }, req);
      return sendJson(res, 201, { ok: true, project: await db.get('SELECT * FROM projects WHERE id = ?', [r.lastInsertRowid]) });
    }
  }
  if (section === 'projects' && id && !action) {
    const projectId = intParam(id);
    const project = await db.get('SELECT * FROM projects WHERE id = ?', [projectId]);
    if (!project) throw httpError(404, 'Project not found.');
    if (method === 'PUT') {
      let fields = {}; let image = null;
      if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
        const parsed = await readMultipart(req, 5 * 1024 * 1024);
        fields = parsed.fields;
        const file = parsed.files.find(f => f.field === 'image' && f.buffer && f.buffer.length);
        if (file) image = { file, info: detectImage(file) };
      } else fields = await readJson(req);
      const title = fields.title !== undefined ? clean(fields.title, 200) : project.title;
      if (title.length < 2) throw httpError(400, 'Project title is required.');
      let imageKey = project.image_key || '';
      if (fields.remove_image !== undefined && boolInt(fields.remove_image, 0) === 1) imageKey = '';
      if (image) {
        imageKey = `projects/${projectId}-${Date.now()}.${image.info.ext}`;
        await storage.put(imageKey, image.file.buffer, image.info.mime);
      }
      await db.run('UPDATE projects SET title = ?, description = ?, location = ?, image_key = ?, status = ?, sort_order = ?, updated_at = ? WHERE id = ?', [title, fields.description !== undefined ? clean(fields.description, 5000) : project.description, fields.location !== undefined ? clean(fields.location, 160) : project.location, imageKey, fields.status !== undefined ? (fields.status === 'archived' ? 'archived' : 'active') : project.status, fields.sort_order !== undefined ? clampInt(fields.sort_order, 0, 999, 0) : project.sort_order, nowIso(), projectId]);
      await auth.logAudit(user, 'project_update', 'project', projectId, { title }, req);
      return sendJson(res, 200, { ok: true, project: await db.get('SELECT * FROM projects WHERE id = ?', [projectId]) });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM projects WHERE id = ?', [projectId]);
      await auth.logAudit(user, 'project_delete', 'project', projectId, { title: project.title }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ staff accounts
  if (section === 'staff' && !id) {
    if (method === 'GET') return sendJson(res, 200, { ok: true, staff: await db.all("SELECT id, username, name, title, department, email, phone, bio, photo_key, active, created_at, updated_at FROM users WHERE role = 'staff' ORDER BY id DESC") });
    if (method === 'POST') {
      const body = await readJson(req);
      const name = clean(body.name, 160);
      const title = clean(body.title, 160) || 'Staff';
      const department = clean(body.department, 160);
      const email = clean(body.email, 190).toLowerCase();
      const phone = clean(body.phone, 30);
      const password = String(body.password || '');
      if (name.length < 2) throw httpError(400, 'Staff name is required.');
      if (password.length < 8 || password.length > 128) throw httpError(400, 'Password must be between 8 and 128 characters.');
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) throw httpError(400, 'Password must include at least one letter and one number.');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw httpError(400, 'Invalid email address.');
      const count = await db.get("SELECT COUNT(*) AS c FROM users WHERE role = 'staff'");
      let seq = Number(count.c) + 1;
      let staffId = '';
      for (let i = 0; i < 50; i++) {
        staffId = `LXS-STF-${String(seq).padStart(4, '0')}`;
        const exists = await db.get('SELECT id FROM users WHERE lower(username) = ?', [staffId.toLowerCase()]);
        if (!exists) break;
        seq++;
      }
      const now = nowIso();
      const r = await db.run('INSERT INTO users (username, name, title, bio, photo_key, email, department, phone, password_hash, role, display_order, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [staffId, name, title, clean(body.bio, 1200), '', email, department, phone, hashPassword(password), 'staff', 0, 1, now, now]);
      await auth.logAudit(user, 'staff_create', 'staff', r.lastInsertRowid, { staffId, name }, req);
      const staff = await db.get('SELECT id, username, name, title, department, email, phone, bio, active, created_at, updated_at FROM users WHERE id = ?', [r.lastInsertRowid]);
      return sendJson(res, 201, { ok: true, staff, initial_password: password });
    }
  }
  if (section === 'staff' && id && !action) {
    const staffId = intParam(id);
    const staff = await db.get("SELECT * FROM users WHERE id = ? AND role = 'staff'", [staffId]);
    if (!staff) throw httpError(404, 'Staff member not found.');
    if (method === 'PUT') {
      const body = await readJson(req);
      const name = body.name !== undefined ? clean(body.name, 160) : staff.name;
      if (name.length < 2) throw httpError(400, 'Staff name is required.');
      const email = body.email !== undefined ? clean(body.email, 190).toLowerCase() : staff.email;
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw httpError(400, 'Invalid email address.');
      const active = body.active !== undefined ? boolInt(body.active, staff.active) : staff.active;
      let passwordHash = staff.password_hash;
      let passwordChanged = false;
      if (body.password) {
        const pwd = String(body.password);
        if (pwd.length < 8 || pwd.length > 128) throw httpError(400, 'Password must be between 8 and 128 characters.');
        if (!/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) throw httpError(400, 'Password must include at least one letter and one number.');
        passwordHash = hashPassword(pwd); passwordChanged = true;
      }
      await db.run('UPDATE users SET name = ?, title = ?, department = ?, email = ?, phone = ?, bio = ?, active = ?, password_hash = ?, updated_at = ? WHERE id = ?', [name, body.title !== undefined ? clean(body.title, 160) : staff.title, body.department !== undefined ? clean(body.department, 160) : staff.department, email, body.phone !== undefined ? clean(body.phone, 30) : staff.phone, body.bio !== undefined ? clean(body.bio, 1200) : staff.bio, active, passwordHash, nowIso(), staffId]);
      await auth.logAudit(user, passwordChanged ? 'staff_password_reset' : 'staff_update', 'staff', staffId, { name }, req);
      return sendJson(res, 200, { ok: true, staff: await db.get('SELECT id, username, name, title, department, email, phone, bio, active, created_at, updated_at FROM users WHERE id = ?', [staffId]), password_changed: passwordChanged });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM sessions WHERE user_id = ?', [staffId]);
      await db.run('DELETE FROM users WHERE id = ?', [staffId]);
      await auth.logAudit(user, 'staff_delete', 'staff', staffId, { staffId: staff.username }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ certificates
  if (section === 'certificates' && !id) {
    if (method === 'GET') return sendJson(res, 200, { ok: true, certificates: await db.all('SELECT * FROM certificates ORDER BY sort_order ASC, id ASC') });
    if (method === 'POST') {
      const body = await readJson(req);
      const code = clean(body.verification_code, 60).toUpperCase().replace(/\s+/g, '-');
      if (!/^[A-Z0-9][A-Z0-9-]{2,59}$/.test(code)) throw httpError(400, 'Verification code must use 3–60 letters, numbers or hyphens.');
      const title = clean(body.title, 200);
      if (title.length < 3) throw httpError(400, 'Certificate title is required.');
      const status = CERT_STATUSES.includes(body.status) ? body.status : 'Active';
      const existing = await db.get('SELECT id FROM certificates WHERE upper(verification_code) = ?', [code]);
      if (existing) throw httpError(409, 'That verification code already exists.');
      const now = nowIso();
      const r = await db.run(
        'INSERT INTO certificates (verification_code, title, authority, standard, certificate_no, holder, status, issued_on, valid_until, description, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [code, title, clean(body.authority, 220), clean(body.standard, 160), clean(body.certificate_no, 160), clean(body.holder, 200) || 'Luxonixstacks LLP', status, isoOrEmpty(body.issued_on), isoOrEmpty(body.valid_until), clean(body.description, 3000), clampInt(body.sort_order, 0, 999, 0), now, now]
      );
      await auth.logAudit(user, 'certificate_create', 'certificate', r.lastInsertRowid, { code, title }, req);
      return sendJson(res, 201, { ok: true, certificate: await db.get('SELECT * FROM certificates WHERE id = ?', [r.lastInsertRowid]) });
    }
  }
  if (section === 'certificates' && id && !action) {
    const certId = intParam(id);
    const cert = await db.get('SELECT * FROM certificates WHERE id = ?', [certId]);
    if (!cert) throw httpError(404, 'Certificate not found.');
    if (method === 'PUT') {
      const body = await readJson(req);
      const code = body.verification_code !== undefined ? clean(body.verification_code, 60).toUpperCase().replace(/\s+/g, '-') : cert.verification_code;
      if (!/^[A-Z0-9][A-Z0-9-]{2,59}$/.test(code)) throw httpError(400, 'Verification code must use 3–60 letters, numbers or hyphens.');
      const dup = await db.get('SELECT id FROM certificates WHERE upper(verification_code) = ? AND id <> ?', [code, certId]);
      if (dup) throw httpError(409, 'That verification code already exists.');
      const title = body.title !== undefined ? clean(body.title, 200) : cert.title;
      if (title.length < 3) throw httpError(400, 'Certificate title is required.');
      const status = body.status !== undefined ? clean(body.status, 40) : cert.status;
      if (!CERT_STATUSES.includes(status)) throw httpError(400, 'Invalid certificate status.');
      await db.run(
        'UPDATE certificates SET verification_code = ?, title = ?, authority = ?, standard = ?, certificate_no = ?, holder = ?, status = ?, issued_on = ?, valid_until = ?, description = ?, sort_order = ?, updated_at = ? WHERE id = ?',
        [code, title, body.authority !== undefined ? clean(body.authority, 220) : cert.authority, body.standard !== undefined ? clean(body.standard, 160) : cert.standard, body.certificate_no !== undefined ? clean(body.certificate_no, 160) : cert.certificate_no, body.holder !== undefined ? (clean(body.holder, 200) || 'Luxonixstacks LLP') : cert.holder, status, body.issued_on !== undefined ? isoOrEmpty(body.issued_on) : cert.issued_on, body.valid_until !== undefined ? isoOrEmpty(body.valid_until) : cert.valid_until, body.description !== undefined ? clean(body.description, 3000) : cert.description, body.sort_order !== undefined ? clampInt(body.sort_order, 0, 999, cert.sort_order) : cert.sort_order, nowIso(), certId]
      );
      await auth.logAudit(user, 'certificate_update', 'certificate', certId, { code, status }, req);
      return sendJson(res, 200, { ok: true, certificate: await db.get('SELECT * FROM certificates WHERE id = ?', [certId]) });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM certificates WHERE id = ?', [certId]);
      await auth.logAudit(user, 'certificate_delete', 'certificate', certId, { code: cert.verification_code }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ team
  if (section === 'team' && !id && method === 'GET') {
    const team = await db.all('SELECT * FROM users ORDER BY display_order ASC, id ASC');
    return sendJson(res, 200, { ok: true, team: team.map(u => Object.assign(publicUser(u), { active: u.active, display_order: u.display_order, username: u.username })) });
  }
  if (section === 'team' && id && !action && method === 'PUT') {
    const memberId = intParam(id);
    const member = await db.get('SELECT * FROM users WHERE id = ?', [memberId]);
    if (!member) throw httpError(404, 'Team member not found.');
    let fields = {};
    let photo = null;
    if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
      const parsed = await readMultipart(req, 4 * 1024 * 1024);
      fields = parsed.fields;
      const file = parsed.files.find(f => f.field === 'photo' && f.buffer && f.buffer.length);
      if (file) photo = { file, info: detectImage(file) };
    } else {
      fields = await readJson(req);
    }
    const name = fields.name !== undefined ? clean(fields.name, 160) : member.name;
    const title = fields.title !== undefined ? clean(fields.title, 160) : member.title;
    const bio = fields.bio !== undefined ? clean(fields.bio, 1200) : member.bio;
    const email = fields.email !== undefined ? clean(fields.email, 190).toLowerCase() : member.email;
    const displayOrder = fields.display_order !== undefined ? clampInt(fields.display_order, 0, 999, member.display_order) : member.display_order;
    const active = fields.active !== undefined ? boolInt(fields.active, member.active) : member.active;
    if (name.length < 2) throw httpError(400, 'Name is required.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw httpError(400, 'Invalid email address.');
    if (memberId === user.id && active === 0) throw httpError(400, 'You cannot deactivate your own account.');
    let photoKey = member.photo_key || '';
    const oldPhoto = photoKey;
    if (fields.remove_photo !== undefined && boolInt(fields.remove_photo, 0) === 1) photoKey = '';
    if (photo) {
      photoKey = `team/${memberId}-${Date.now()}.${photo.info.ext}`;
      await storage.put(photoKey, photo.file.buffer, photo.info.mime);
    }
    await db.run('UPDATE users SET name = ?, title = ?, bio = ?, email = ?, display_order = ?, active = ?, photo_key = ?, updated_at = ? WHERE id = ?', [name, title, bio, email, displayOrder, active, photoKey, nowIso(), memberId]);
    if (oldPhoto && oldPhoto !== photoKey) await storage.remove(oldPhoto).catch(() => {});
    await auth.logAudit(user, 'team_update', 'user', memberId, { name, title, active, photo_changed: !!photo || photoKey !== oldPhoto }, req);
    const updated = await db.get('SELECT * FROM users WHERE id = ?', [memberId]);
    return sendJson(res, 200, { ok: true, member: Object.assign(publicUser(updated), { active: updated.active, display_order: updated.display_order, username: updated.username }) });
  }

  // ------------------------------------------------------------------ documents
  if (section === 'documents' && !id) {
    if (method === 'GET') {
      const documents = await db.all(
        `SELECT d.*, (SELECT COUNT(*) FROM download_requests r WHERE r.document_id = d.id AND r.status = 'pending') AS pending_requests
         FROM documents d ORDER BY d.created_at DESC, d.id DESC`
      );
      return sendJson(res, 200, { ok: true, documents });
    }
    if (method === 'POST') {
      const { fields, files } = await readMultipart(req, 22 * 1024 * 1024);
      const title = clean(fields.title, 220);
      const description = clean(fields.description, 3000);
      const category = clean(fields.category, 100) || 'General';
      const visibility = fields.visibility === 'private' ? 'private' : 'requestable';
      if (title.length < 2) throw httpError(400, 'Document title is required.');
      const file = files.find(f => f.field === 'file' && f.buffer && f.buffer.length);
      if (!file) throw httpError(400, 'Please choose a file to upload.');
      if (file.buffer.length > 20 * 1024 * 1024) throw httpError(413, 'Document must be 20 MB or smaller.');
      const ext = (file.filename.match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase();
      if (!DOC_EXTENSIONS.includes(ext)) throw httpError(400, 'Unsupported document type. Upload PDF, Office, text, CSV, ZIP or image files.');
      const fileName = storage.safeFileName(file.filename);
      const key = `documents/${Date.now()}-${fileName}`;
      await storage.put(key, file.buffer, storage.mimeFor(fileName));
      const now = nowIso();
      const r = await db.run(
        'INSERT INTO documents (title, description, category, file_key, file_name, mime_type, size_bytes, visibility, uploaded_by, download_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [title, description, category, key, fileName, storage.mimeFor(fileName), file.buffer.length, visibility, user.id, 0, now, now]
      );
      await auth.logAudit(user, 'document_upload', 'document', r.lastInsertRowid, { title, file: fileName, size: file.buffer.length, visibility }, req);
      return sendJson(res, 201, { ok: true, document: await db.get('SELECT * FROM documents WHERE id = ?', [r.lastInsertRowid]) });
    }
  }
  if (section === 'documents' && id && action === 'download' && method === 'GET') {
    const doc = await db.get('SELECT * FROM documents WHERE id = ?', [intParam(id)]);
    if (!doc) throw httpError(404, 'Document not found.');
    const buffer = await storage.get(doc.file_key);
    await db.run('UPDATE documents SET download_count = download_count + 1, updated_at = ? WHERE id = ?', [nowIso(), doc.id]);
    const fileName = storage.safeFileName(doc.file_name);
    res.writeHead(200, {
      'Content-Type': doc.mime_type || storage.mimeFor(fileName),
      'Content-Length': buffer.length,
      'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Cache-Control': 'private, no-store'
    });
    return res.end(buffer);
  }
  if (section === 'documents' && id && !action) {
    const docId = intParam(id);
    const doc = await db.get('SELECT * FROM documents WHERE id = ?', [docId]);
    if (!doc) throw httpError(404, 'Document not found.');
    if (method === 'PUT') {
      let fields = {};
      let file = null;
      if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
        const parsed = await readMultipart(req, 22 * 1024 * 1024);
        fields = parsed.fields;
        file = parsed.files.find(f => f.field === 'file' && f.buffer && f.buffer.length) || null;
      } else fields = await readJson(req);
      const title = fields.title !== undefined ? clean(fields.title, 220) : doc.title;
      const description = fields.description !== undefined ? clean(fields.description, 3000) : doc.description;
      const category = fields.category !== undefined ? (clean(fields.category, 100) || 'General') : doc.category;
      const visibility = fields.visibility !== undefined ? (fields.visibility === 'private' ? 'private' : 'requestable') : doc.visibility;
      if (title.length < 2) throw httpError(400, 'Document title is required.');
      let key = doc.file_key, fileName = doc.file_name, mime = doc.mime_type, size = doc.size_bytes;
      if (file) {
        if (file.buffer.length > 20 * 1024 * 1024) throw httpError(413, 'Document must be 20 MB or smaller.');
        const ext = (file.filename.match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase();
        if (!DOC_EXTENSIONS.includes(ext)) throw httpError(400, 'Unsupported document type.');
        fileName = storage.safeFileName(file.filename);
        key = `documents/${Date.now()}-${fileName}`;
        mime = storage.mimeFor(fileName);
        size = file.buffer.length;
        await storage.put(key, file.buffer, mime);
      }
      await db.run('UPDATE documents SET title = ?, description = ?, category = ?, visibility = ?, file_key = ?, file_name = ?, mime_type = ?, size_bytes = ?, updated_at = ? WHERE id = ?', [title, description, category, visibility, key, fileName, mime, size, nowIso(), docId]);
      if (key !== doc.file_key) await storage.remove(doc.file_key).catch(() => {});
      await auth.logAudit(user, 'document_update', 'document', docId, { title, visibility, replaced_file: !!file }, req);
      return sendJson(res, 200, { ok: true, document: await db.get('SELECT * FROM documents WHERE id = ?', [docId]) });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM download_requests WHERE document_id = ?', [docId]);
      await db.run('DELETE FROM documents WHERE id = ?', [docId]);
      await storage.remove(doc.file_key).catch(() => {});
      await auth.logAudit(user, 'document_delete', 'document', docId, { title: doc.title }, req);
      return sendJson(res, 200, { ok: true });
    }
  }

  // ------------------------------------------------------------------ download requests
  if (section === 'download-requests' && !id && method === 'GET') {
    const status = clean(url.searchParams.get('status') || 'all', 30);
    let sql = `SELECT r.*, d.title AS document_title, d.file_name, d.size_bytes, d.category, d.visibility
               FROM download_requests r LEFT JOIN documents d ON d.id = r.document_id WHERE 1=1`;
    const params = [];
    if (['pending', 'approved', 'rejected', 'expired'].includes(status)) { sql += ' AND r.status = ?'; params.push(status); }
    sql += ' ORDER BY r.created_at DESC, r.id DESC LIMIT 300';
    const rows = await db.all(sql, params);
    const now = nowIso();
    return sendJson(res, 200, { ok: true, requests: rows.map(r => Object.assign({}, r, { effective_status: r.status === 'approved' && (r.token_expires_at <= now || r.download_count >= r.max_downloads) ? 'expired' : r.status, downloads_left: Math.max(0, r.max_downloads - r.download_count) })) });
  }
  if (section === 'download-requests' && id && (action === 'approve' || action === 'reject') && method === 'POST') {
    const requestId = intParam(id);
    const row = await db.get(
      `SELECT r.*, d.title AS document_title, d.file_name FROM download_requests r LEFT JOIN documents d ON d.id = r.document_id WHERE r.id = ?`, [requestId]
    );
    if (!row) throw httpError(404, 'Download request not found.');
    if (row.status !== 'pending') throw httpError(409, `This request is already ${row.status}.`);
    const now = nowIso();
    if (action === 'approve') {
      const body = await readJson(req, 16 * 1024).catch(() => ({}));
      const maxDownloads = clampInt(body.max_downloads, 1, 10, 3);
      const token = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
      await db.run(
        `UPDATE download_requests SET status = 'approved', token = ?, token_hash = ?, token_expires_at = ?, max_downloads = ?, reviewed_by = ?, reviewer_name = ?, reviewed_at = ?, updated_at = ? WHERE id = ?`,
        [token, sha256(token), expiresAt, maxDownloads, user.id, user.name, now, now, requestId]
      );
      const link = `${config.siteUrl}/api/download/${token}`;
      await mailer.sendMail({
        to: row.requester_email,
        subject: `Approved: ${row.document_title} — download link ${row.reference}`,
        text: `Hello ${row.requester_name},\n\nYour request to download "${row.document_title}" has been approved by ${user.name}, ${user.title || 'Managing Director'} at Luxonixstacks LLP.\n\nDownload link:\n${link}\n\nThis link expires on ${expiresAt.slice(0, 10)} and allows ${maxDownloads} download(s).\nReference: ${row.reference}\n\nIf you did not request this document, please contact us immediately at ${config.mailTo}.\n\nRegards,\nLuxonixstacks LLP`,
        relatedType: 'download_request', relatedId: row.reference
      }).catch(err => console.error('Approval mail failed:', err.message));
      await auth.logAudit(user, 'download_request_approve', 'download_request', requestId, { reference: row.reference, document: row.document_title, max_downloads: maxDownloads }, req);
      return sendJson(res, 200, { ok: true, message: 'Request approved. The download link has been emailed to the requester.', download_url: link, expires_at: expiresAt });
    }
    const body = await readJson(req, 16 * 1024).catch(() => ({}));
    const reason = clean(body.reason, 1000) || 'The request did not meet our document sharing requirements.';
    await db.run(
      `UPDATE download_requests SET status = 'rejected', rejection_reason = ?, reviewed_by = ?, reviewer_name = ?, reviewed_at = ?, updated_at = ? WHERE id = ?`,
      [reason, user.id, user.name, now, now, requestId]
    );
    await mailer.sendMail({
      to: row.requester_email,
      subject: `Update on your download request ${row.reference}`,
      text: `Hello ${row.requester_name},\n\nThank you for your interest in "${row.document_title}". After review, we are unable to approve this download request at this time.\n\nReason: ${reason}\nReference: ${row.reference}\n\nYou may reply to ${config.mailTo} if you believe this was made in error.\n\nRegards,\nLuxonixstacks LLP`,
      relatedType: 'download_request', relatedId: row.reference
    }).catch(err => console.error('Rejection mail failed:', err.message));
    await auth.logAudit(user, 'download_request_reject', 'download_request', requestId, { reference: row.reference, reason }, req);
    return sendJson(res, 200, { ok: true, message: 'Request rejected and the requester has been notified.' });
  }

  // ------------------------------------------------------------------ content
  if (section === 'content' && !id) {
    if (method === 'GET') return sendJson(res, 200, { ok: true, content: await getContent() });
    if (method === 'PUT') {
      const body = await readJson(req, 300 * 1024);
      const incoming = body.content && typeof body.content === 'object' ? body.content : body;
      const current = await getContent();
      const candidate = merge(current, incoming);
      const cleanContent = {};
      for (const key of CONTENT_KEYS) cleanContent[key] = sanitizeContentValue(candidate[key], DEFAULT_CONTENT[key]);
      for (const key of CONTENT_KEYS) await setContentKey(key, cleanContent[key]);
      await auth.logAudit(user, 'content_update', 'settings', 'website', { sections: Object.keys(incoming).filter(k => CONTENT_KEYS.includes(k)) }, req);
      return sendJson(res, 200, { ok: true, content: await getContent(), message: 'Website content saved and published.' });
    }
  }

  // ------------------------------------------------------------------ mails
  if (section === 'mails' && !id && method === 'GET') {
    const mails = await db.all('SELECT * FROM mails ORDER BY created_at DESC, id DESC LIMIT 150');
    return sendJson(res, 200, { ok: true, mails, smtp_configured: !!config.smtp.pass });
  }
  if (section === 'mails' && id && action === 'resend' && method === 'POST') {
    const mail = await db.get('SELECT * FROM mails WHERE id = ?', [intParam(id)]);
    if (!mail) throw httpError(404, 'Email not found.');
    const result = await mailer.sendMail({ to: mail.to_email, subject: mail.subject, text: mail.body, relatedType: mail.related_type, relatedId: mail.related_id });
    await auth.logAudit(user, 'mail_resend', 'mail', mail.id, { to: mail.to_email, result: result.status }, req);
    return sendJson(res, 200, { ok: true, result, message: result.status === 'sent' ? 'Email sent.' : result.status === 'outbox' ? 'Saved to outbox (SMTP is not configured).' : `Email failed: ${result.error}` });
  }

  // ------------------------------------------------------------------ audit
  if (section === 'audit' && method === 'GET') {
    const limit = clampInt(url.searchParams.get('limit'), 1, 500, 200);
    const logs = await db.all('SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT ?', [limit]);
    return sendJson(res, 200, { ok: true, logs });
  }

  // ------------------------------------------------------------------ exports
  if (section === 'export' && id && method === 'GET') {
    const type = id.replace(/\.csv$/i, '');
    let csv = '';
    let filename = `luxonixstacks-${type}-${nowIso().slice(0, 10)}.csv`;
    if (type === 'leads') {
      const rows = await db.all('SELECT * FROM leads ORDER BY created_at DESC, id DESC');
      csv = toCsv(rows, [
        { label: 'Reference', key: 'reference' }, { label: 'Received', key: 'created_at' }, { label: 'Name', key: 'name' },
        { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Company', key: 'company' },
        { label: 'Service', key: 'service' }, { label: 'Budget', key: 'budget' }, { label: 'Status', key: 'status' },
        { label: 'Requirement', key: 'message' }, { label: 'Internal notes', key: 'notes' }
      ]);
    } else if (type === 'applications') {
      const rows = await db.all('SELECT * FROM applications ORDER BY created_at DESC, id DESC');
      csv = toCsv(rows, [
        { label: 'Reference', key: 'reference' }, { label: 'Received', key: 'created_at' }, { label: 'Type', key: 'type' },
        { label: 'Name', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' },
        { label: 'Position', key: 'position' }, { label: 'Qualification', key: 'qualification' }, { label: 'Experience', key: 'experience' },
        { label: 'Status', key: 'status' }, { label: 'Resume file', key: 'resume_name' }, { label: 'Cover note', key: 'cover_letter' }, { label: 'Internal notes', key: 'notes' }
      ]);
    } else if (type === 'visitors') {
      const rows = await db.all('SELECT * FROM visitors ORDER BY created_at DESC, id DESC LIMIT 10000');
      csv = toCsv(rows, [
        { label: 'Recorded at', key: 'created_at' }, { label: 'Visitor ID', key: 'visitor_id' }, { label: 'Page', key: 'path' },
        { label: 'Referrer', key: 'referrer' }, { label: 'IP', key: 'ip' }, { label: 'User agent', key: 'user_agent' }
      ]);
    } else if (type === 'download-requests') {
      const rows = await db.all(
        `SELECT r.*, d.title AS document_title FROM download_requests r LEFT JOIN documents d ON d.id = r.document_id ORDER BY r.created_at DESC, r.id DESC`
      );
      csv = toCsv(rows, [
        { label: 'Reference', key: 'reference' }, { label: 'Requested', key: 'created_at' }, { label: 'Document', key: 'document_title' },
        { label: 'Requester', key: 'requester_name' }, { label: 'Email', key: 'requester_email' }, { label: 'Phone', key: 'requester_phone' },
        { label: 'Organisation', key: 'organization' }, { label: 'Purpose', key: 'purpose' }, { label: 'Status', key: 'status' },
        { label: 'Reviewed by', key: 'reviewer_name' }, { label: 'Reviewed at', key: 'reviewed_at' }, { label: 'Downloads', key: 'download_count' },
        { label: 'Expires', key: 'token_expires_at' }, { label: 'Reason', key: 'rejection_reason' }
      ]);
    } else throw httpError(404, 'Unknown export type.');
    await auth.logAudit(user, 'export_download', 'export', type, {}, req);
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': Buffer.byteLength(csv),
      'Cache-Control': 'private, no-store'
    });
    return res.end(csv);
  }

  if (section === 'backup' && method === 'GET') {
    const tables = ['leads', 'applications', 'visitors', 'certificates', 'documents', 'download_requests', 'jobs', 'mails', 'audit_logs'];
    const backup = { exported_at: nowIso(), exported_by: user.name, version: 1, settings: await getContent(), users: [], data: {} };
    const users = await db.all('SELECT id, username, name, title, bio, photo_key, email, role, display_order, active, created_at, updated_at FROM users ORDER BY id');
    backup.users = users;
    for (const table of tables) backup.data[table] = await db.all(`SELECT * FROM ${table} ORDER BY id`);
    for (const r of backup.data.download_requests || []) { delete r.token; delete r.token_hash; }
    const json = JSON.stringify(backup, null, 2);
    const filename = `luxonixstacks-backup-${nowIso().slice(0, 10)}.json`;
    await auth.logAudit(user, 'backup_download', 'backup', 'all', {}, req);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': Buffer.byteLength(json),
      'Cache-Control': 'private, no-store'
    });
    return res.end(json);
  }

  throw httpError(404, 'Admin endpoint not found.');
}

module.exports = { handleAdmin };
