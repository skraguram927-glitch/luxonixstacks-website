'use strict';
const crypto = require('crypto');
const db = require('./db');
const storage = require('./storage');
const { nowIso, clean, sha256 } = require('./utils');
const { httpError } = require('./http');
const templates = require('./templates');

const REF_PREFIX = 'LSISR2026';
const DOWNLOAD_TOKEN_TTL_MS = 15 * 60 * 1000;
const POST_COMPLETION_RELEASE_MS = 24 * 60 * 60 * 1000;
const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];

function normalizeReference(value) {
  return clean(value, 80).toUpperCase().replace(/\s+/g, '');
}

function parseReferenceSequence(ref) {
  const m = /^LSISR2026(\d+)$/i.exec(String(ref || '').trim());
  return m ? Number.parseInt(m[1], 10) : 0;
}


function normalizeApprovalStatus(value) {
  const status = clean(value, 20).toLowerCase();
  return APPROVAL_STATUSES.includes(status) ? status : 'pending';
}

function completionTimestamp(cert) {
  const completed = clean(cert && cert.completed_at, 80);
  if (completed) {
    const parsed = Date.parse(completed);
    if (Number.isFinite(parsed)) return parsed;
  }
  const end = clean(cert && cert.end_date, 40);
  if (/^\d{4}-\d{2}-\d{2}$/.test(end)) {
    const parsed = Date.parse(`${end}T23:59:59.999Z`);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

// Release rule: a certificate is visible/downloadable when an MD has approved it OR
// 24 hours have passed after internship completion (end of end_date day + 24 hours,
// or completed_at + 24 hours when completed_at is recorded). Without either, it stays locked.
function certificateEligibility(cert, now = new Date()) {
  const approvalStatus = normalizeApprovalStatus(cert && cert.approval_status);
  const approved = approvalStatus === 'approved';
  const completionEnd = completionTimestamp(cert || {});
  const availableAtMs = completionEnd === null ? null : completionEnd + POST_COMPLETION_RELEASE_MS;
  const availableAt = availableAtMs === null ? null : new Date(availableAtMs).toISOString();
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  const autoReleased = availableAtMs !== null && Number.isFinite(nowMs) && nowMs >= availableAtMs;
  const eligible = approved || autoReleased;
  let reason = 'pending_approval';
  let message = 'Certificate release is pending MD approval. It will unlock automatically 24 hours after internship completion.';
  if (approved) {
    reason = 'md_approved';
    message = 'Certificate released by managing director approval.';
  } else if (eligible) {
    reason = 'auto_released';
    message = 'Certificate released 24 hours after internship completion.';
  } else if (approvalStatus === 'rejected') {
    reason = 'rejected_pending_auto_release';
    message = availableAt
      ? `Certificate release is not approved by a managing director. It will unlock automatically after ${availableAt} (24 hours after internship completion).`
      : 'Certificate release is not approved by a managing director and no internship completion date is recorded.';
  } else if (availableAt) {
    reason = 'pending_auto_release';
    message = `Certificate is pending MD approval. It will unlock automatically after ${availableAt} (24 hours after internship completion).`;
  } else {
    reason = 'pending_approval';
    message = 'Certificate is pending MD approval. Internship completion date is not recorded, so it stays locked until a managing director approves it.';
  }
  return {
    eligible,
    approval_status: approvalStatus,
    approved,
    auto_released: autoReleased,
    completed_at: completionEnd === null ? null : new Date(completionEnd).toISOString(),
    available_at: availableAt,
    eligibility_reason: reason,
    eligibility_message: message,
    certificate_emailed_at: clean(cert && cert.certificate_emailed_at, 80),
    already_emailed: Boolean(clean(cert && cert.certificate_emailed_at, 80))
  };
}

function decorateCertificate(cert, now = new Date()) {
  if (!cert) return cert;
  return Object.assign({}, cert, certificateEligibility(cert, now));
}

async function nextReferenceNumber() {
  const rows = await db.all("SELECT reference_number FROM internship_certificates WHERE upper(reference_number) LIKE 'LSISR2026%'");
  let max = 0;
  for (const row of rows) {
    const n = parseReferenceSequence(row.reference_number);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return REF_PREFIX + String(max + 1).padStart(3, '0');
}

async function referenceExists(ref, excludeId = null) {
  if (!ref) return false;
  const row = excludeId
    ? await db.get('SELECT id FROM internship_certificates WHERE upper(reference_number) = ? AND id <> ? LIMIT 1', [String(ref).toUpperCase(), excludeId])
    : await db.get('SELECT id FROM internship_certificates WHERE upper(reference_number) = ? LIMIT 1', [String(ref).toUpperCase()]);
  return Boolean(row);
}

async function resolveCertificateByIdentifier(input = {}) {
  const fields = [
    input.certificate_number, input.certificateNumber, input.code,
    input.reference_number, input.referenceNumber, input.reference,
    input.email, input.identifier
  ].map(v => clean(v, 190)).filter(Boolean);
  if (!fields.length) return { error: 'missing' };

  for (const raw of fields) {
    const isEmailValue = raw.includes('@');
    if (isEmailValue) {
      const email = raw.toLowerCase();
      const matches = await db.all('SELECT * FROM internship_certificates WHERE lower(email) = ? ORDER BY id ASC', [email]);
      if (!matches.length) continue;
      const active = matches.filter(c => String(c.status || '').toLowerCase() === 'active');
      if (active.length > 1) {
        throw httpError(409, 'Multiple active internship certificates are registered with this email address. Please enter your reference number instead.');
      }
      if (active.length === 1) return { cert: active[0] };
      return { cert: matches[0] };
    }
    const code = raw.toUpperCase();
    const cert = await db.get(
      'SELECT * FROM internship_certificates WHERE upper(certificate_number) = ? OR upper(reference_number) = ? LIMIT 1',
      [code, code]
    );
    if (cert) return { cert };
  }
  return { cert: null };
}

async function certificateDocument(cert) {
  const fileName = storage.safeFileName(cert.certificate_file_name || `Internship-Certificate-${cert.reference_number || cert.certificate_number}.pdf`);
  if (cert.certificate_file_key) {
    try {
      return { buffer: await storage.get(cert.certificate_file_key), fileName, source: 'uploaded' };
    } catch (err) {
      console.error('[internship] stored certificate file unavailable, using generated fallback:', err.message);
    }
  }
  const generated = await templates.generateDocument('certificate', cert);
  return { buffer: generated.buffer, fileName: `Internship-Certificate-${cert.reference_number || cert.certificate_number}.pdf`, source: 'generated', template_source: generated.source, template_warning: generated.warning || '' };
}

async function offerLetterDocument(cert) {
  const fileName = storage.safeFileName(cert.offer_letter_file_name || `Offer-Letter-${cert.reference_number || cert.certificate_number}.pdf`);
  if (cert.offer_letter_file_key) {
    try {
      return { buffer: await storage.get(cert.offer_letter_file_key), fileName, source: 'uploaded' };
    } catch (err) {
      console.error('[internship] stored offer letter file unavailable, using generated fallback:', err.message);
    }
  }
  const generated = await templates.generateDocument('offer_letter', cert);
  return { buffer: generated.buffer, fileName: `Offer-Letter-${cert.reference_number || cert.certificate_number}.pdf`, source: 'generated', template_source: generated.source, template_warning: generated.warning || '' };
}

async function createDownloadTokens(certificateId) {
  const now = nowIso();
  const expiresAt = new Date(Date.now() + DOWNLOAD_TOKEN_TTL_MS).toISOString();
  const result = {};
  for (const kind of ['certificate', 'offer_letter']) {
    const token = crypto.randomBytes(32).toString('hex');
    await db.run(
      'INSERT INTO internship_download_tokens (certificate_id, kind, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
      [certificateId, kind, sha256(token), expiresAt, now]
    );
    result[kind] = { token, url: `/api/internship-certificates/download/${token}` };
  }
  await db.run('DELETE FROM internship_download_tokens WHERE expires_at <= ?', [now]).catch(() => {});
  return { expires_at: expiresAt, expires_in_seconds: Math.floor(DOWNLOAD_TOKEN_TTL_MS / 1000), certificate: result.certificate, offer_letter: result.offer_letter };
}

async function findDownloadToken(token) {
  const value = clean(token, 128);
  if (!/^[a-f0-9]{32,128}$/i.test(value)) return null;
  const row = await db.get('SELECT * FROM internship_download_tokens WHERE token_hash = ? LIMIT 1', [sha256(value)]);
  if (!row) return null;
  if (row.expires_at <= nowIso()) return { expired: true, row };
  return { row };
}

module.exports = {
  REF_PREFIX,
  POST_COMPLETION_RELEASE_MS,
  APPROVAL_STATUSES,
  normalizeApprovalStatus,
  certificateEligibility,
  decorateCertificate,
  normalizeReference,
  nextReferenceNumber,
  referenceExists,
  resolveCertificateByIdentifier,
  certificateDocument,
  offerLetterDocument,
  createDownloadTokens,
  findDownloadToken
};
