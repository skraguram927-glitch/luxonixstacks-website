'use strict';
const crypto = require('crypto');
const config = require('../lib/config');
const db = require('../lib/db');
const storage = require('../lib/storage');
const mailer = require('../lib/mailer');
const sms = require('../lib/sms');
const auth = require('../lib/auth');
const internship = require('../lib/internship');
const { getContent } = require('../lib/content');
const { readJson, readMultipart, sendJson, httpError } = require('../lib/http');
const { clean, isEmail, reference, nowIso, uid, sha256, parseCookies, formatBytes } = require('../lib/utils');

let reviewCache = { key: '', expires: 0, data: null };

function publicCert(cert) {
  return {
    id: cert.id, verification_code: cert.verification_code, title: cert.title, authority: cert.authority, standard: cert.standard,
    holder: cert.holder, status: cert.status, issued_on: cert.issued_on, valid_until: cert.valid_until,
    description: cert.description, sort_order: cert.sort_order
  };
}

async function googleReviews(reviews) {
  const placeId = clean(reviews.place_id || config.google.placeId, 200);
  const apiKey = config.google.mapsApiKey;
  const base = {
    live: false, rating: null, total: 0, reviews: [],
    google_link: reviews.google_link || '', map_embed: reviews.map_embed || '',
    heading: reviews.heading || '', note: reviews.note || ''
  };
  if (!apiKey || !placeId) return base;
  const key = `${placeId}:${apiKey.slice(-6)}`;
  if (reviewCache.key === key && reviewCache.expires > Date.now()) return Object.assign({}, base, reviewCache.data);
  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'displayName,rating,userRatingCount,reviews,googleMapsUri'
      },
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error(`Places API ${response.status}`);
    const data = await response.json();
    const result = {
      live: true,
      rating: typeof data.rating === 'number' ? data.rating : null,
      total: Number(data.userRatingCount || 0),
      google_link: data.googleMapsUri || base.google_link,
      map_embed: base.map_embed,
      heading: base.heading,
      note: base.note,
      reviews: (data.reviews || []).slice(0, 6).map(r => ({
        author: r.authorAttribution ? r.authorAttribution.displayName : 'Google user',
        photo: r.authorAttribution ? (r.authorAttribution.photoUri || '') : '',
        rating: r.rating || null,
        text: r.text ? r.text.text : '',
        when: r.relativePublishTimeDescription || '',
        url: r.googleMapsUri || base.google_link
      }))
    };
    reviewCache = { key, expires: Date.now() + 30 * 60 * 1000, data: result };
    return Object.assign({}, base, result);
  } catch (err) {
    console.error('[reviews] Google Places lookup failed:', err.message);
    return base;
  }
}

async function handlePublic(req, res, url) {
  const path = url.pathname;
  const method = req.method;

  if (path === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { ok: true, service: 'luxonixstacks-website', db: db.client, storage: config.storage.driver, time: nowIso() });
  }

  if (path === '/api/site' && method === 'GET') {
    const content = await getContent();
    const team = await db.all("SELECT id, name, title, bio, photo_key, display_order, updated_at FROM users WHERE active = 1 AND role = 'managing_director' ORDER BY display_order ASC, id ASC");
    const certificates = await db.all("SELECT id, verification_code, title, authority, standard, holder, status, issued_on, valid_until, description, sort_order FROM certificates WHERE status = 'Active' ORDER BY sort_order ASC, id ASC");
    const jobs = await db.all("SELECT id, title, type, department, location, description, status FROM jobs WHERE status = 'open' ORDER BY id ASC");
    const products = await db.all("SELECT id, type, name, description, price_label, price_amount, features, availability, sort_order FROM products WHERE status = 'active' ORDER BY type ASC, sort_order ASC, id ASC");
    const projects = await db.all("SELECT id, title, description, location, image_key, sort_order, updated_at FROM projects WHERE status = 'active' ORDER BY sort_order ASC, id ASC");
    const reviews = await googleReviews(content.reviews || {});
    return sendJson(res, 200, {
      ok: true,
      content,
      team: team.map(m => ({
        id: m.id, name: m.name, title: m.title, bio: m.bio, display_order: m.display_order,
        photo_url: m.photo_key ? `/api/team/${m.id}/photo?v=${encodeURIComponent(String(m.updated_at || '').slice(0, 19))}` : null
      })),
      certificates,
      products,
      projects: projects.map(p => ({ id: p.id, title: p.title, description: p.description, location: p.location, image_url: p.image_key ? `/api/projects/${p.id}/image?v=${encodeURIComponent(String(p.updated_at || '').slice(0, 19))}` : null })),
      jobs,
      reviews
    });
  }

  if (path.startsWith('/api/team/') && path.endsWith('/photo') && method === 'GET') {
    const id = Number(path.split('/')[3]);
    if (!Number.isInteger(id)) throw httpError(404, 'Photo not found.');
    const user = await db.get('SELECT photo_key FROM users WHERE id = ? AND active = 1', [id]);
    if (!user || !user.photo_key) throw httpError(404, 'Photo not found.');
    try {
      const buffer = await storage.get(user.photo_key);
      res.writeHead(200, {
        'Content-Type': storage.mimeFor(user.photo_key),
        'Content-Length': buffer.length,
        'Cache-Control': 'public, max-age=3600'
      });
      return res.end(buffer);
    } catch { throw httpError(404, 'Photo not found.'); }
  }

  if (path.startsWith('/api/projects/') && path.endsWith('/image') && method === 'GET') {
    const id = Number(path.split('/')[3]);
    if (!Number.isInteger(id)) throw httpError(404, 'Project image not found.');
    const project = await db.get('SELECT image_key FROM projects WHERE id = ?', [id]);
    if (!project || !project.image_key) throw httpError(404, 'Project image not found.');
    try {
      const buffer = await storage.get(project.image_key);
      res.writeHead(200, { 'Content-Type': storage.mimeFor(project.image_key), 'Content-Length': buffer.length, 'Cache-Control': 'public, max-age=3600' });
      return res.end(buffer);
    } catch { throw httpError(404, 'Project image not found.'); }
  }

  if (path === '/api/jobs' && method === 'GET') {
    const jobs = await db.all("SELECT id, title, type, department, location, description, status FROM jobs WHERE status = 'open' ORDER BY id ASC");
    return sendJson(res, 200, { ok: true, jobs });
  }

  if (path === '/api/certificates/verify' && method === 'GET') {
    const code = clean(url.searchParams.get('code') || '', 80).toUpperCase();
    return verifyCertificate(res, code);
  }

  if (path === '/api/certificates/verify' && method === 'POST') {
    const limit = auth.rateLimit(`verify:${auth.clientIp(req)}`, 60, 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many verification attempts. Please wait a minute.');
    const body = await readJson(req);
    return verifyCertificate(res, clean(body.code || '', 80).toUpperCase());
  }

  if (path === '/api/internship-certificates/request-otp' && method === 'POST') {
    const limit = auth.rateLimit(`intotp:req:${auth.clientIp(req)}`, 10, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many OTP requests. Please wait a few minutes and try again.');
    const body = await readJson(req, 16 * 1024);
    const resolved = await internship.resolveCertificateByIdentifier(body);
    if (resolved.error === 'missing') throw httpError(400, 'Please enter your reference number or registered email address.');
    const cert = resolved.cert;
    if (!cert) throw httpError(404, 'No internship certificate matches that reference number or registered email. Check the details and try again.');
    if (String(cert.status || '').toLowerCase() !== 'active') throw httpError(403, `This certificate is not active (status: ${cert.status}). Please contact Luxonixstacks LLP.`);
    const email = clean(cert.email || '', 190).toLowerCase();
    if (!isEmail(email)) throw httpError(409, 'No email address is registered for this certificate. Please contact Luxonixstacks LLP.');
    const mobile = sms.normalizeMobile(cert.mobile) || String(cert.mobile || '');
    const number = cert.certificate_number;
    const refNumber = cert.reference_number || '';
    // Invalidate previous OTPs for this certificate and create a fresh one.
    await db.run('UPDATE internship_otps SET consumed = 1 WHERE certificate_id = ? AND consumed = 0', [cert.id]);
    const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const salt = crypto.randomBytes(8).toString('hex');
    const otpHash = `${salt}$${sha256(salt + ':' + otp)}`;
    const now = nowIso();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    await db.run('INSERT INTO internship_otps (certificate_id, mobile, email, otp_hash, expires_at, attempts, consumed, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [cert.id, mobile, email, otpHash, expiresAt, 0, 0, now]);
    const maskedEmail = mailer.maskEmail(email);
    const eligibility = internship.certificateEligibility(cert);
    const baseResponse = { certificate_number: number, reference_number: refNumber, masked_email: maskedEmail, expires_in_seconds: 600, eligible: eligibility.eligible, approval_status: eligibility.approval_status, available_at: eligibility.available_at, eligibility_message: eligibility.eligibility_message };
    const mailConfigured = Boolean(config.resend.apiKey || config.smtp.pass);
    if (!mailConfigured) {
      console.log(`[mail][demo] OTP for ${refNumber || number} / ${number} (${maskedEmail}): ${otp}`);
      return sendJson(res, 200, Object.assign({ ok: true, sent: false, demo: true, provider: 'demo', demo_otp: otp, message: 'Demo mode: email delivery is not configured, so the OTP is shown here for preview.' }, baseResponse));
    }
    let result;
    try {
      result = await mailer.sendMail({
        to: email,
        subject: `Luxonixstacks internship certificate verification OTP — ${refNumber || number} / ${number}`,
        text: `Hello ${cert.candidate_name || 'Intern'},\n\nYour one-time password (OTP) to verify internship certificate ${number} (Reference No: ${refNumber || '-'}) is:\n\n${otp}\n\nCertificate number: ${number}\nReference number: ${refNumber || '-'}\n\nThis OTP is valid for 10 minutes and can be used only once.\n\nDo not share this OTP with anyone. Luxonixstacks LLP will never ask you for this code.\n\nIf you did not request this OTP, you can ignore this email.\n\nRegards,\nLuxonixstacks LLP`,
        relatedType: 'internship_otp',
        relatedId: refNumber || number
      });
    } catch (err) {
      console.error('[mail] OTP delivery failed:', err.message);
      throw httpError(502, 'Could not send the OTP email. Please try again in a few minutes.');
    }
    if (result && result.status === 'sent') {
      const provider = result.provider || (config.resend.apiKey ? 'resend' : 'smtp');
      return sendJson(res, 200, Object.assign({ ok: true, sent: true, demo: false, provider, message: 'OTP sent to the registered email address.' }, baseResponse));
    }
    console.error('[mail] OTP delivery failed:', result && result.error ? result.error : 'unknown error');
    throw httpError(502, 'Could not send the OTP email. Please try again in a few minutes.');
  }

  if (path === '/api/internship-certificates/verify-otp' && method === 'POST') {
    const limit = auth.rateLimit(`intotp:verify:${auth.clientIp(req)}`, 20, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many verification attempts. Please wait a few minutes and try again.');
    const body = await readJson(req, 16 * 1024);
    const resolved = await internship.resolveCertificateByIdentifier(body);
    if (resolved.error === 'missing') throw httpError(400, 'Please enter your reference number.');
    const cert = resolved.cert;
    const otp = clean(body.otp || '', 10);
    if (!cert) throw httpError(404, 'No internship certificate matches that reference number.');
    if (!/^[0-9]{6}$/.test(otp)) throw httpError(400, 'Please enter the 6-digit OTP sent to the registered email address.');
    if (String(cert.status || '').toLowerCase() !== 'active') throw httpError(403, `This certificate is not active (status: ${cert.status}). Please contact Luxonixstacks LLP.`);
    const record = await db.get('SELECT * FROM internship_otps WHERE certificate_id = ? AND consumed = 0 ORDER BY id DESC LIMIT 1', [cert.id]);
    if (!record) throw httpError(400, 'Please request an OTP first.');
    if (record.expires_at <= nowIso()) throw httpError(410, 'This OTP has expired. Please request a new OTP.');
    if (Number(record.attempts) >= 5) throw httpError(429, 'Too many incorrect attempts. Please request a new OTP.');
    const [salt, expected] = String(record.otp_hash).split('$');
    const actual = sha256(String(salt) + ':' + otp);
    const matches = expected && actual.length === expected.length && crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
    if (!matches) {
      await db.run('UPDATE internship_otps SET attempts = attempts + 1 WHERE id = ?', [record.id]);
      throw httpError(401, 'The OTP is incorrect. Please check and try again.');
    }
    await db.run('UPDATE internship_otps SET consumed = 1 WHERE id = ?', [record.id]);

    const refNumber = cert.reference_number || '';
    const number = cert.certificate_number;
    const eligibility = internship.certificateEligibility(cert);
    const certificatePayload = {
      certificate_number: cert.certificate_number,
      reference_number: refNumber,
      candidate_name: cert.candidate_name,
      program: cert.program,
      start_date: cert.start_date,
      end_date: cert.end_date,
      issued_on: cert.issued_on,
      status: cert.status,
      organisation: 'Luxonixstacks LLP',
      mobile_masked: sms.maskMobile(cert.mobile),
      email_masked: mailer.maskEmail(cert.email || '')
    };

    if (!eligibility.eligible) {
      return sendJson(res, 200, {
        ok: true, verified: true, eligible: false,
        approval_status: eligibility.approval_status,
        available_at: eligibility.available_at,
        eligibility_message: eligibility.eligibility_message,
        certificate_emailed_at: eligibility.certificate_emailed_at,
        already_emailed: false,
        emailed: false, email_status: 'not_sent', email_message: '',
        message: eligibility.eligibility_message,
        certificate: certificatePayload
      });
    }

    const tokenSet = await internship.createDownloadTokens(cert.id);
    let emailed = false;
    let alreadyEmailed = eligibility.already_emailed;
    let emailStatus = alreadyEmailed ? 'already_sent' : 'failed';
    let emailMessage = '';
    if (alreadyEmailed) {
      emailed = true;
      emailMessage = `Certificate already emailed to ${mailer.maskEmail(cert.email)}.`;
    } else {
      const certDoc = await internship.certificateDocument(cert);
      const offerDoc = await internship.offerLetterDocument(cert);
      try {
        const mailResult = await mailer.sendMail({
          to: cert.email,
          subject: `Luxonixstacks internship certificate and offer letter — ${refNumber || number} (${number})`,
          text: `Hello ${cert.candidate_name || 'Intern'},\n\nYour internship certificate and offer letter are attached to this email.\n\nReference number: ${refNumber || '-'}\nCertificate number: ${number}\nInternship / programme: ${cert.program || '-'}\nStart date: ${cert.start_date || '-'}\nEnd date: ${cert.end_date || '-'}\nIssued on: ${cert.issued_on || '-'}\nStatus: ${cert.status || 'Active'}\n\nAttachments:\n- ${certDoc.fileName}\n- ${offerDoc.fileName}\n\nYou can also download both documents from the verification page during this session.\n\nRegards,\nLuxonixstacks LLP`,
          attachments: [
            { filename: certDoc.fileName, content: certDoc.buffer, contentType: 'application/pdf' },
            { filename: offerDoc.fileName, content: offerDoc.buffer, contentType: 'application/pdf' }
          ],
          relatedType: 'internship_verification',
          relatedId: refNumber || number
        });
        emailStatus = (mailResult && mailResult.status) || 'failed';
        emailed = emailStatus === 'sent';
        if (emailed) {
          const emailedAt = nowIso();
          await db.run('UPDATE internship_certificates SET certificate_emailed_at = ?, updated_at = ? WHERE id = ?', [emailedAt, emailedAt, cert.id]);
          cert.certificate_emailed_at = emailedAt;
          alreadyEmailed = true;
          emailMessage = `Certificate and offer letter emailed to ${mailer.maskEmail(cert.email)}.`;
        } else if (emailStatus === 'outbox') {
          emailMessage = 'Certificate and offer letter are ready to download. Email delivery is not configured, so a copy was saved to the outbox.';
        } else {
          emailMessage = 'Certificate and offer letter are ready to download. The email could not be sent: ' + ((mailResult && mailResult.error) || 'email delivery failed');
        }
      } catch (err) {
        console.error('[mail] Verified certificate delivery failed:', err.message);
        emailStatus = 'failed';
        emailMessage = 'Certificate and offer letter are ready to download. The email could not be sent: ' + String(err.message || err);
      }
    }

    const downloadLinks = {
      certificate: tokenSet.certificate.url,
      offer_letter: tokenSet.offer_letter.url,
      expires_at: tokenSet.expires_at,
      expires_in_seconds: tokenSet.expires_in_seconds
    };
    let responseMessage = 'OTP verified. Certificate and offer letter are ready to download.';
    if (emailed && alreadyEmailed && emailStatus === 'already_sent') responseMessage = 'OTP verified. Certificate already emailed to the registered email address.';
    else if (emailed) responseMessage = 'OTP verified. Certificate and offer letter emailed to the registered email address.';
    return sendJson(res, 200, {
      ok: true, verified: true, eligible: true,
      approval_status: eligibility.approval_status,
      available_at: eligibility.available_at,
      eligibility_message: eligibility.eligibility_message,
      certificate_emailed_at: cert.certificate_emailed_at || '',
      already_emailed: Boolean(alreadyEmailed),
      message: responseMessage,
      emailed, email_status: emailStatus, email_message: emailMessage,
      download_links: downloadLinks,
      certificate_download_url: downloadLinks.certificate,
      offer_letter_download_url: downloadLinks.offer_letter,
      certificate: certificatePayload
    });
  }

  if (path.startsWith('/api/internship-certificates/download/') && method === 'GET') {
    const limit = auth.rateLimit(`intdl:${auth.clientIp(req)}`, 60, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many download attempts. Please try again in a few minutes.');
    const token = clean(path.slice('/api/internship-certificates/download/'.length), 128);
    const found = await internship.findDownloadToken(token);
    if (!found) throw httpError(404, 'This download link is invalid.');
    if (found.expired) throw httpError(410, 'This download link has expired. Please verify the certificate again to receive a fresh link.');
    const cert = await db.get('SELECT * FROM internship_certificates WHERE id = ?', [found.row.certificate_id]);
    if (!cert) throw httpError(404, 'Certificate record not found.');
    if (String(cert.status || '').toLowerCase() !== 'active') throw httpError(403, `This certificate is not active (status: ${cert.status}).`);
    const eligibility = internship.certificateEligibility(cert);
    if (!eligibility.eligible) throw httpError(403, eligibility.eligibility_message);
    const doc = found.row.kind === 'offer_letter'
      ? await internship.offerLetterDocument(cert)
      : await internship.certificateDocument(cert);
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

  if (path === '/api/documents/public' && method === 'GET') {
    const docs = await db.all("SELECT id, title, description, category, file_name, size_bytes, updated_at FROM documents WHERE visibility = 'requestable' ORDER BY created_at DESC, id DESC");
    return sendJson(res, 200, { ok: true, documents: docs });
  }

  if (path === '/api/track' && method === 'POST') {
    const limit = auth.rateLimit(`track:${auth.clientIp(req)}`, 180, 60 * 1000);
    if (!limit.allowed) return sendJson(res, 202, { ok: true });
    const body = await readJson(req, 16 * 1024);
    const cookies = parseCookies(req);
    let visitorId = clean(cookies.lxs_vid || '', 80);
    if (!/^v_[a-f0-9]{16,64}$/.test(visitorId)) {
      visitorId = uid('v_');
      res.setHeader('Set-Cookie', `lxs_vid=${visitorId}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${config.isProd ? '; Secure' : ''}`);
    }
    const pagePath = clean(body.path || '/', 300).split('?')[0];
    const referrer = clean(body.referrer || req.headers.referer || '', 500);
    await db.run('INSERT INTO visitors (visitor_id, ip, user_agent, path, referrer, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      visitorId, auth.clientIp(req).slice(0, 80), String(req.headers['user-agent'] || '').slice(0, 500), pagePath, referrer, nowIso()
    ]);
    return sendJson(res, 202, { ok: true });
  }

  if (path === '/api/contact' && method === 'POST') {
    const limit = auth.rateLimit(`contact:${auth.clientIp(req)}`, 8, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many requests. Please try again in a few minutes.');
    const body = await readJson(req, 64 * 1024);
    const ref = reference('ENQ');
    if (clean(body.website || '', 200)) return sendJson(res, 200, { ok: true, reference: ref });
    const name = clean(body.name, 120);
    const email = clean(body.email, 190).toLowerCase();
    const phone = clean(body.phone, 30);
    const company = clean(body.company, 150);
    const service = clean(body.service, 120);
    const budget = clean(body.budget, 80);
    const message = clean(body.message, 5000);
    if (name.length < 2) throw httpError(400, 'Please enter your full name.');
    if (!isEmail(email)) throw httpError(400, 'Please enter a valid email address.');
    if (phone && !/^[0-9+\-()\s]{6,30}$/.test(phone)) throw httpError(400, 'Please enter a valid phone number.');
    if (message.length < 5) throw httpError(400, 'Please tell us a little about your requirement.');
    const now = nowIso();
    await db.run(
      'INSERT INTO leads (reference, name, email, phone, company, service, budget, message, status, notes, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [ref, name, email, phone, company, service, budget, message, 'new', '', 'website', now, now]
    );
    await mailer.notifyAdmin(
      `New website enquiry ${ref} — ${name}`,
      `New enquiry received from the Luxonixstacks website.\n\nReference: ${ref}\nName: ${name}\nEmail: ${email}\nPhone: ${phone || '—'}\nCompany: ${company || '—'}\nService: ${service || '—'}\nBudget: ${budget || '—'}\n\nRequirement:\n${message}\n\nManage this enquiry in the Managing Director Portal:\n${config.siteUrl}/portal`,
      'lead', String(ref)
    ).catch(err => console.error('Lead mail failed:', err.message));
    return sendJson(res, 201, { ok: true, reference: ref, message: 'Thank you. Your enquiry has been recorded and our team will contact you shortly.' });
  }

  if (path === '/api/applications' && method === 'POST') {
    const limit = auth.rateLimit(`apply:${auth.clientIp(req)}`, 6, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many applications submitted. Please try again later.');
    const { fields, files } = await readMultipart(req, 8 * 1024 * 1024);
    const ref = reference('APP');
    if (clean(fields.website || '', 200)) return sendJson(res, 201, { ok: true, reference: ref });
    const type = fields.type === 'internship' ? 'internship' : 'job';
    const name = clean(fields.name, 120);
    const email = clean(fields.email, 190).toLowerCase();
    const phone = clean(fields.phone, 30);
    const position = clean(fields.position, 160) || 'General application';
    const qualification = clean(fields.qualification, 190);
    const experience = clean(fields.experience, 80);
    const cover = clean(fields.cover_letter, 6000);
    if (name.length < 2) throw httpError(400, 'Please enter your full name.');
    if (!isEmail(email)) throw httpError(400, 'Please enter a valid email address.');
    if (phone && !/^[0-9+\-()\s]{6,30}$/.test(phone)) throw httpError(400, 'Please enter a valid phone number.');
    let resume = null;
    const file = files.find(f => f.field === 'resume' && f.buffer && f.buffer.length);
    if (!file) throw httpError(400, 'Resume is required. Please upload a PDF, DOC or DOCX file.');
    if (file) {
      const ext = (file.filename.match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase();
      if (!['.pdf', '.doc', '.docx'].includes(ext)) throw httpError(400, 'Resume must be a PDF, DOC or DOCX file.');
      if (file.buffer.length > 5 * 1024 * 1024) throw httpError(413, 'Resume must be 5 MB or smaller.');
      const key = `resumes/${ref}-${storage.safeFileName(file.filename)}`;
      await storage.put(key, file.buffer, storage.mimeFor(file.filename));
      resume = { key, name: storage.safeFileName(file.filename), mime: storage.mimeFor(file.filename), size: file.buffer.length };
    }
    const now = nowIso();
    await db.run(
      'INSERT INTO applications (reference, type, name, email, phone, position, qualification, experience, cover_letter, resume_key, resume_name, resume_mime, resume_size, status, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [ref, type, name, email, phone, position, qualification, experience, cover, resume ? resume.key : '', resume ? resume.name : '', resume ? resume.mime : '', resume ? resume.size : 0, 'new', '', now, now]
    );
    await mailer.notifyAdmin(
      `New ${type === 'internship' ? 'internship' : 'job'} application ${ref} — ${name}`,
      `A new application was submitted on the Luxonixstacks website.\n\nReference: ${ref}\nType: ${type === 'internship' ? 'Internship' : 'Job'}\nName: ${name}\nEmail: ${email}\nPhone: ${phone || '—'}\nPosition: ${position}\nQualification: ${qualification || '—'}\nExperience: ${experience || '—'}\nResume: ${resume ? `${resume.name} (${formatBytes(resume.size)}) — available in the portal` : 'Not attached'}\n\nCover note:\n${cover || '—'}\n\nReview this application in the Managing Director Portal:\n${config.siteUrl}/portal`,
      'application', ref
    ).catch(err => console.error('Application mail failed:', err.message));
    return sendJson(res, 201, { ok: true, reference: ref, message: 'Application received. Our team will review it and contact you if there is a fit.' });
  }

  if (path === '/api/download-requests' && method === 'POST') {
    const limit = auth.rateLimit(`dlreq:${auth.clientIp(req)}`, 8, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many requests. Please try again later.');
    const body = await readJson(req, 32 * 1024);
    const ref = reference('DL');
    if (clean(body.website || '', 200)) return sendJson(res, 201, { ok: true, reference: ref });
    const documentId = Number(body.document_id);
    const doc = await db.get("SELECT * FROM documents WHERE id = ? AND visibility = 'requestable'", [documentId]);
    if (!doc) throw httpError(404, 'The requested document is not available.');
    const name = clean(body.name, 120);
    const email = clean(body.email, 190).toLowerCase();
    const phone = clean(body.phone, 30);
    const organization = clean(body.organization, 160);
    const purpose = clean(body.purpose, 1000);
    if (name.length < 2) throw httpError(400, 'Please enter your full name.');
    if (!isEmail(email)) throw httpError(400, 'Please enter a valid email address.');
    if (purpose.length < 5) throw httpError(400, 'Please state the purpose of your download request.');
    const now = nowIso();
    await db.run(
      'INSERT INTO download_requests (reference, document_id, requester_name, requester_email, requester_phone, organization, purpose, status, token, token_hash, token_expires_at, download_count, max_downloads, reviewed_by, reviewer_name, reviewed_at, rejection_reason, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [ref, doc.id, name, email, phone, organization, purpose, 'pending', '', '', '', 0, 3, null, '', '', '', now, now]
    );
    await mailer.notifyAdmin(
      `Document download approval needed ${ref} — ${doc.title}`,
      `A new document download request is waiting for managing director approval.\n\nReference: ${ref}\nDocument: ${doc.title}\nRequester: ${name}\nEmail: ${email}\nPhone: ${phone || '—'}\nOrganisation: ${organization || '—'}\nPurpose: ${purpose}\n\nApprove or reject it in the Managing Director Portal:\n${config.siteUrl}/portal`,
      'download_request', ref
    ).catch(err => console.error('Download request admin mail failed:', err.message));
    await mailer.sendMail({
      to: email,
      subject: `Download request received — ${ref}`,
      text: `Hello ${name},\n\nWe have received your request to download "${doc.title}" from Luxonixstacks LLP.\n\nReference: ${ref}\nStatus: Pending managing director approval\n\nYou can check the status here:\n${config.siteUrl}/documents?reference=${encodeURIComponent(ref)}&email=${encodeURIComponent(email)}\n\nYou will receive another email with the download link once a managing director approves your request.\n\nRegards,\nLuxonixstacks LLP`,
      relatedType: 'download_request', relatedId: ref
    }).catch(err => console.error('Download request requester mail failed:', err.message));
    return sendJson(res, 201, { ok: true, reference: ref, message: 'Request submitted. A managing director will review it; approved requests receive a download link by email.' });
  }

  if (path === '/api/download-requests/status' && method === 'GET') {
    const limit = auth.rateLimit(`dlstatus:${auth.clientIp(req)}`, 40, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many status checks. Please try again later.');
    const ref = clean(url.searchParams.get('reference') || '', 60).toUpperCase();
    const email = clean(url.searchParams.get('email') || '', 190).toLowerCase();
    if (!ref || !isEmail(email)) throw httpError(400, 'Reference number and email are required.');
    const row = await db.get(
      `SELECT r.*, d.title AS document_title, d.file_name, d.size_bytes, d.category
       FROM download_requests r JOIN documents d ON d.id = r.document_id
       WHERE upper(r.reference) = ? AND lower(r.requester_email) = ? LIMIT 1`, [ref, email]
    );
    if (!row) throw httpError(404, 'No request found for that reference and email.');
    let status = row.status;
    if (status === 'approved' && (!row.token_expires_at || row.token_expires_at <= nowIso() || row.download_count >= row.max_downloads)) status = 'expired';
    const result = {
      ok: true, reference: row.reference, status, document_title: row.document_title,
      file_name: row.file_name, size_bytes: row.size_bytes, category: row.category,
      requested_at: row.created_at, reviewed_at: row.reviewed_at || null,
      rejection_reason: row.rejection_reason || '',
      downloads_left: status === 'approved' ? Math.max(0, row.max_downloads - row.download_count) : 0,
      expires_at: row.token_expires_at || null
    };
    if (status === 'approved') result.download_url = `${config.siteUrl}/api/download/${row.token}`;
    return sendJson(res, 200, result);
  }

  if (path.startsWith('/api/download/') && method === 'GET') {
    const limit = auth.rateLimit(`download:${auth.clientIp(req)}`, 60, 10 * 60 * 1000);
    if (!limit.allowed) throw httpError(429, 'Too many download attempts.');
    const token = clean(path.slice('/api/download/'.length), 128);
    if (!/^[a-f0-9]{32,128}$/i.test(token)) throw httpError(404, 'This download link is invalid.');
    const row = await db.get(
      `SELECT r.*, d.title, d.file_key, d.file_name, d.mime_type, d.size_bytes, d.id AS doc_id
       FROM download_requests r JOIN documents d ON d.id = r.document_id WHERE r.token_hash = ? LIMIT 1`, [sha256(token)]
    );
    if (!row || row.status !== 'approved') throw httpError(404, 'This download link is invalid or has not been approved.');
    if (!row.token_expires_at || row.token_expires_at <= nowIso()) throw httpError(410, 'This download link has expired.');
    if (row.download_count >= row.max_downloads) throw httpError(410, 'This download link has reached its download limit.');
    const buffer = await storage.get(row.file_key);
    await db.run('UPDATE download_requests SET download_count = download_count + 1, updated_at = ? WHERE id = ?', [nowIso(), row.id]);
    await db.run('UPDATE documents SET download_count = download_count + 1, updated_at = ? WHERE id = ?', [nowIso(), row.doc_id]);
    const fileName = storage.safeFileName(row.file_name);
    res.writeHead(200, {
      'Content-Type': row.mime_type || storage.mimeFor(fileName),
      'Content-Length': buffer.length,
      'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    return res.end(buffer);
  }

  return false;
}

async function verifyCertificate(res, code) {
  if (!code) throw httpError(400, 'Please enter a certificate verification code.');
  const cert = await db.get('SELECT * FROM certificates WHERE upper(verification_code) = ? LIMIT 1', [code]);
  if (!cert) return sendJson(res, 404, { ok: false, verified: false, message: 'No certificate record matches that verification code. Check the code printed on the certificate or contact us.' });
  const verified = String(cert.status).toLowerCase() === 'active';
  return sendJson(res, 200, {
    ok: true, verified,
    message: verified ? 'Certificate record verified against Luxonixstacks LLP records.' : `Record found, but its current status is ${cert.status}.`,
    certificate: {
      title: cert.title, authority: cert.authority, standard: cert.standard, certificate_no: cert.certificate_no,
      holder: cert.holder, status: cert.status, issued_on: cert.issued_on, valid_until: cert.valid_until,
      description: cert.description, verification_code: cert.verification_code, updated_at: cert.updated_at
    }
  });
}

module.exports = { handlePublic };
