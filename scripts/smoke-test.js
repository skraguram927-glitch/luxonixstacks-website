'use strict';
/* End-to-end smoke test. Starts an isolated server with a temporary SQLite DB and storage. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = 3210 + Math.floor(Math.random() * 200);
const BASE = `http://127.0.0.1:${PORT}`;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'lxs-smoke-'));
const DB_FILE = path.join(TMP, 'test.sqlite');
const STORAGE_DIR = path.join(TMP, 'storage');
let child;
let passed = 0, failed = 0;
const failures = [];

function check(name, cond, extra) {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; failures.push(name + (extra ? ` — ${extra}` : '')); console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
}
function jar() {
  const cookies = new Map();
  return {
    header() { return Array.from(cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; '); },
    absorb(res) {
      const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
      for (const line of list) { const pair = line.split(';')[0]; const i = pair.indexOf('='); if (i > 0) cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim()); }
    },
    clear() { cookies.clear(); }
  };
}
async function req(pathname, opts = {}) {
  const headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
  let body = opts.body;
  if (body && !(body instanceof FormData) && typeof body !== 'string' && !Buffer.isBuffer(body)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
  if (opts.cookieJar) { const c = opts.cookieJar.header(); if (c) headers.Cookie = c; }
  const res = await fetch(BASE + pathname, { method: opts.method || 'GET', headers, body, redirect: opts.redirect || 'follow' });
  if (opts.cookieJar) opts.cookieJar.absorb(res);
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch (e) {}
  return { status: res.status, data, text, headers: res.headers };
}
async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(BASE + '/api/health'); if (r.ok) return; } catch (e) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Server did not start in time.');
}
function sqliteRun(sql, params = []) {
  const { DatabaseSync } = require('node:sqlite');
  const conn = new DatabaseSync(DB_FILE);
  try { conn.prepare(sql).run(...params); } finally { conn.close(); }
}
function startServer() {
  child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: Object.assign({}, process.env, {
      NODE_ENV: 'test', PORT: String(PORT), SITE_URL: BASE, DB_CLIENT: 'sqlite', SQLITE_FILE: DB_FILE,
      STORAGE_DRIVER: 'local', STORAGE_DIR, SMTP_PASS: '', SMTP_USER: '', MAIL_TO: 'luxonixstacks@gmail.com', GOOGLE_MAPS_API_KEY: '', GOOGLE_PLACE_ID: ''
    }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', d => { if (process.env.SMOKE_VERBOSE) process.stdout.write('[server] ' + d); });
  child.stderr.on('data', d => { if (process.env.SMOKE_VERBOSE) process.stderr.write('[server-err] ' + d); });
}

(async () => {
  startServer();
  try {
    await waitForServer();
    const admin = jar(); const visitor = jar();

    console.log('\nPublic website & API');
    let r = await req('/api/site');
    check('GET /api/site returns site content', r.status === 200 && r.data.ok && r.data.content.brand.email === 'luxonixstacks@gmail.com');
    check('3 managing directors are published', r.data.team.length === 3 && r.data.team[0].name === 'Raguram SK');
    check('4 certification records are published', r.data.certificates.length === 4);
    check('3 job openings are published', r.data.jobs.length === 3);
    check('brand phone and address are correct', r.data.content.brand.phone === '9342320225' && /Mallur, Salem, Tamil Nadu 636203/.test(r.data.content.brand.address) && !/Vengampatti/.test(r.data.content.brand.address));
    const home = await req('/');
    check('homepage HTML is served', home.status === 200 && home.text.includes('Luxonixstacks') && home.text.includes('Internship certificate verification'));
    const portalPage = await req('/portal');
    check('portal HTML is served', portalPage.status === 200 && portalPage.text.includes('Managing Director sign in'));
    const verifyPage = await req('/verify');
    check('verify route redirects to home internship section', verifyPage.status === 200 && verifyPage.text.includes('/#certifications'));
    const css = await req('/css/site.css');
    check('stylesheet is served', css.status === 200 && css.text.length > 10000);
    const logo = await req('/assets/logo-mark.png');
    check('logo asset is served', logo.status === 200 && logo.headers.get('content-type') === 'image/png');

    console.log('\nCertificate verification');
    r = await req('/api/certificates/verify', { method: 'POST', body: { code: 'lxs-iso-9001-2015' } });
    check('valid code verifies (case-insensitive)', r.status === 200 && r.data.verified === true && r.data.certificate.standard === 'ISO 9001:2015 (Non-IAF)');
    r = await req('/api/certificates/verify', { method: 'POST', body: { code: 'NOT-A-REAL-CODE' } });
    check('unknown code is rejected', r.status === 404 && r.data.verified === false);
    r = await req('/api/certificates/verify?code=LXS-MCA');
    check('GET verify endpoint works', r.status === 200 && r.data.verified === true);

    console.log('\nVisitor tracking');
    r = await req('/api/track', { method: 'POST', body: { path: '/', referrer: 'https://example.com' }, cookieJar: visitor });
    check('first page view is recorded', r.status === 202 && !!visitor.header().includes('lxs_vid'));
    await req('/api/track', { method: 'POST', body: { path: '/verify' }, cookieJar: visitor });
    await req('/api/track', { method: 'POST', body: { path: '/verify' }, cookieJar: visitor });

    console.log('\nContact enquiry');
    r = await req('/api/contact', { method: 'POST', body: { name: 'Smoke Tester', email: 'smoke@example.com', phone: '+91 90000 00000', company: 'Smoke Labs', service: 'Cloud & DevOps', budget: '₹2,00,000 – ₹10,00,000', message: 'We need a cloud migration and a customer portal.' } });
    check('contact form creates an enquiry', r.status === 201 && /^ENQ-/.test(r.data.reference || ''));
    const leadRef = r.data.reference;
    r = await req('/api/contact', { method: 'POST', body: { name: 'X', email: 'bad-email', message: 'hello' } });
    check('invalid contact email is rejected', r.status === 400);

    console.log('\nJob application');
    const appForm = new FormData();
    appForm.append('type', 'job'); appForm.append('position', 'Full Stack Developer'); appForm.append('name', 'Applicant One'); appForm.append('email', 'applicant@example.com'); appForm.append('phone', '+91 90000 00001'); appForm.append('qualification', 'B.E. CSE'); appForm.append('experience', 'Fresher'); appForm.append('cover_letter', 'I would like to build products with your team.');
    appForm.append('resume', new Blob(['%PDF-1.4\n% smoke test resume\n'], { type: 'application/pdf' }), 'resume.pdf');
    r = await req('/api/applications', { method: 'POST', body: appForm });
    check('application with resume is recorded', r.status === 201 && /^APP-/.test(r.data.reference || ''));
    const appRef = r.data.reference;
    const badForm = new FormData();
    badForm.append('name', 'Bad File'); badForm.append('email', 'badfile@example.com'); badForm.append('phone', '9000000002'); badForm.append('resume', new Blob(['not allowed'], { type: 'text/plain' }), 'virus.exe');
    r = await req('/api/applications', { method: 'POST', body: badForm });
    check('unsafe resume file type is rejected', r.status === 400);

    console.log('\nDocument room & approval workflow');
    r = await req('/api/documents/public');
    check('seeded company profile is requestable', r.status === 200 && r.data.documents.some(d => d.title === 'Luxonixstacks Company Profile'));
    const seededDoc = r.data.documents.find(d => d.title === 'Luxonixstacks Company Profile');
    r = await req('/api/download-requests', { method: 'POST', body: { document_id: seededDoc.id, name: 'External Reviewer', email: 'reviewer@example.com', phone: '9000000003', organization: 'Due Diligence Ltd', purpose: 'Vendor onboarding review' } });
    check('external download request is created', r.status === 201 && /^DL-/.test(r.data.reference || ''));
    const reqRef = r.data.reference;
    r = await req('/api/download-requests/status?reference=' + encodeURIComponent(reqRef) + '&email=reviewer@example.com');
    check('request starts as pending', r.status === 200 && r.data.status === 'pending');

    console.log('\nAuthentication');
    r = await req('/api/auth/login', { method: 'POST', body: { username: 'partner1', password: 'wrong-password' } });
    check('wrong password is rejected', r.status === 401);
    r = await req('/api/auth/login', { method: 'POST', body: { username: 'partner1', password: 'Anu25@' }, cookieJar: admin });
    check('Partner 1 can sign in', r.status === 200 && r.data.user.name === 'Raguram SK');
    r = await req('/api/auth/me', { cookieJar: admin });
    check('session is authenticated', r.status === 200 && r.data.authenticated === true);
    const admin2 = jar(); const admin3 = jar();
    r = await req('/api/auth/login', { method: 'POST', body: { username: 'Logeshwaran M', password: 'Logesh21@' }, cookieJar: admin2 });
    check('Partner 2 can sign in by name', r.status === 200 && r.data.user.name === 'Logeshwaran M');
    r = await req('/api/auth/login', { method: 'POST', body: { username: 'partner3', password: 'Jeevika17@' }, cookieJar: admin3 });
    check('Partner 3 can sign in', r.status === 200 && r.data.user.name === 'Jeevika K');
    r = await req('/api/auth/login', { method: 'POST', body: { username: 'partner2', password: 'Jeevika17@' } });
    check('cross-partner password is rejected', r.status === 401);
    r = await req('/api/admin/overview');
    check('admin API rejects anonymous access', r.status === 401);

    console.log('\nPortal dashboard & data');
    r = await req('/api/admin/overview', { cookieJar: admin });
    check('overview counts are correct', r.status === 200 && r.data.counts.leads_new === 1 && r.data.counts.applications_new === 1 && r.data.counts.requests_pending === 1 && r.data.counts.views_30d === 3 && r.data.counts.visitors_unique_30d === 1);
    r = await req('/api/admin/leads?q=Smoke', { cookieJar: admin });
    check('lead search finds the enquiry', r.status === 200 && r.data.leads.length === 1 && r.data.leads[0].reference === leadRef);
    const leadId = r.data.leads[0].id;
    r = await req('/api/admin/leads/' + leadId, { method: 'PATCH', body: { status: 'contacted', notes: 'Called and scheduled a discovery call.' }, cookieJar: admin });
    check('lead status and notes can be updated', r.status === 200 && r.data.lead.status === 'contacted' && /discovery/.test(r.data.lead.notes));
    r = await req('/api/admin/applications', { cookieJar: admin });
    check('application appears in portal', r.status === 200 && r.data.applications.length === 1 && r.data.applications[0].reference === appRef && r.data.applications[0].resume_key);
    const appId = r.data.applications[0].id;
    r = await req('/api/admin/applications/' + appId + '/resume', { cookieJar: admin });
    check('resume can be downloaded by an MD', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('smoke test resume'));
    r = await req('/api/admin/visitors?days=30', { cookieJar: admin });
    check('visitor analytics are aggregated', r.status === 200 && r.data.totals.views === 3 && r.data.totals.unique === 1 && r.data.pages.length === 2);

    console.log('\nMD decision emails & document templates');
    r = await req('/api/admin/leads/' + leadId + '/decision', { method: 'POST', body: { decision: 'accepted', message: 'Please share your availability for a call.' }, cookieJar: admin });
    check('MD can accept an enquiry and trigger a decision email', r.status === 200 && r.data.ok && r.data.decision === 'accepted' && r.data.lead.decision === 'accepted' && r.data.lead.status === 'won' && r.data.lead.reply_message === 'Please share your availability for a call.');
    check('decision email delivery status is returned and logged in outbox mode', r.data.email_sent === false && r.data.email_status === 'outbox' && /outbox|SMTP_PASS/i.test(r.data.lead.reply_error || ''));
    r = await req('/api/admin/leads/' + leadId + '/decision', { method: 'POST', body: { decision: 'accepted', message: 'Please share your availability for a call.' }, cookieJar: admin });
    check('unchanged decision does not send a duplicate email', r.status === 200 && r.data.skipped === true && /unchanged/i.test(r.data.message || ''));
    r = await req('/api/admin/mails', { cookieJar: admin });
    const leadDecisionMailsBeforeResend = r.data.mails.filter(m => m.related_type === 'lead_decision' && m.related_id === leadRef);
    check('lead decision email is logged once with recipient, subject and custom message', leadDecisionMailsBeforeResend.length === 1 && leadDecisionMailsBeforeResend[0].to_email === 'smoke@example.com' && /Enquiry accepted/.test(leadDecisionMailsBeforeResend[0].subject) && leadDecisionMailsBeforeResend[0].body.includes('Please share your availability for a call.'));
    r = await req('/api/admin/leads/' + leadId + '/decision', { method: 'POST', body: { decision: 'accepted', message: 'Please share your availability for a call.', resend: 1 }, cookieJar: admin });
    check('MD can explicitly resend a decision email', r.status === 200 && r.data.skipped !== true && r.data.email_status === 'outbox');
    r = await req('/api/admin/mails', { cookieJar: admin });
    check('explicit resend logs a second decision email', r.data.mails.filter(m => m.related_type === 'lead_decision' && m.related_id === leadRef).length === 2);
    r = await req('/api/admin/applications/' + appId + '/decision', { method: 'POST', body: { decision: 'rejected' }, cookieJar: admin });
    check('MD can reject a job application and trigger the rejection email', r.status === 200 && r.data.decision === 'rejected' && r.data.application.status === 'rejected' && r.data.email_status === 'outbox');
    r = await req('/api/admin/mails', { cookieJar: admin });
    const appDecisionMail = r.data.mails.find(m => m.related_type === 'application_decision' && m.related_id === appRef);
    check('application decision email is logged with candidate role context', Boolean(appDecisionMail) && appDecisionMail.to_email === 'applicant@example.com' && /Application update/.test(appDecisionMail.subject) && appDecisionMail.body.includes('Full Stack Developer'));
    r = await req('/api/admin/applications/' + appId + '/decision', { method: 'POST', body: { decision: 'rejected' }, cookieJar: admin });
    check('unchanged application rejection is not emailed twice', r.status === 200 && r.data.skipped === true);

    r = await req('/api/admin/templates', { cookieJar: admin });
    check('document template settings expose certificate and offer letter defaults', r.status === 200 && r.data.templates.length === 2 && r.data.templates.every(t => t.source === 'default' && t.placeholders.includes('candidate_name') && t.placeholders.includes('reference_number')));
    r = await req('/api/admin/templates/certificate/preview', { cookieJar: admin });
    check('MD can preview a sample certificate PDF from the default template', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('LSISR2026001'));
    const tplForm = new FormData();
    tplForm.append('file', new Blob(['<html><body><h1>Custom Certificate Marker</h1><p>This certifies {{candidate_name}}</p><p>Reference: {{reference_number}} / {{certificate_number}}</p><p>{{program}} · {{issued_on}}</p><p>{{company_name}}</p></body></html>'], { type: 'text/html' }), 'custom-certificate.html');
    r = await req('/api/admin/templates/certificate', { method: 'POST', body: tplForm, cookieJar: admin });
    check('MD can upload an HTML certificate template with placeholders', r.status === 200 && r.data.template.source === 'uploaded' && r.data.template.file_name === 'custom-certificate.html');
    const badTplForm = new FormData();
    badTplForm.append('file', new Blob(['<p>No placeholders in this template</p>'], { type: 'text/html' }), 'invalid.html');
    r = await req('/api/admin/templates/certificate', { method: 'POST', body: badTplForm, cookieJar: admin });
    check('invalid template without placeholders is rejected with a clear error', r.status === 400 && /placeholder/i.test(r.data.error || ''));
    r = await req('/api/admin/internship-certificates', { cookieJar: admin });
    const seededIntCert = r.data.certificates.find(c => !c.certificate_file_key);
    r = await req('/api/admin/internship-certificates/' + seededIntCert.id + '/certificate', { cookieJar: admin });
    check('generated certificate PDF uses the uploaded template with candidate details', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('Custom Certificate Marker') && r.text.includes(seededIntCert.reference_number) && r.text.includes(seededIntCert.candidate_name));
    r = await req('/api/admin/templates/certificate/reset', { method: 'POST', cookieJar: admin });
    check('MD can reset an uploaded template to the built-in default', r.status === 200 && r.data.template.source === 'default');
    r = await req('/api/admin/internship-certificates/' + seededIntCert.id + '/offer-letter', { cookieJar: admin });
    check('generated offer letter PDF includes default template branding and LSISR reference', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes(seededIntCert.reference_number) && r.text.includes('Luxonixstacks LLP'));

    console.log('\nInternship reference numbers, uploads & OTP identifiers');
    r = await req('/api/admin/internship-certificates', { cookieJar: admin });
    check('seeded internship certificates have sequential reference numbers', r.status === 200 && r.data.certificates.some(c => c.reference_number === 'LSISR2026001') && r.data.certificates.some(c => c.reference_number === 'LSISR2026002'));
    const intForm = new FormData();
    intForm.append('certificate_number', 'TEST-INT-9001'); intForm.append('candidate_name', 'Reference Tester'); intForm.append('mobile', '9000000010'); intForm.append('email', 'ref.tester@example.com'); intForm.append('program', 'QA Internship'); intForm.append('start_date', '2026-06-01'); intForm.append('end_date', '2026-11-30'); intForm.append('issued_on', '2026-12-05'); intForm.append('status', 'Active');
    intForm.append('certificate_file', new Blob(['%PDF-1.4\n% uploaded certificate test\n'], { type: 'application/pdf' }), 'uploaded-cert.pdf');
    r = await req('/api/admin/internship-certificates', { method: 'POST', body: intForm, cookieJar: admin });
    check('new internship certificate auto-generates next LSISR reference and stores PDF upload', r.status === 201 && r.data.certificate.reference_number === 'LSISR2026003' && r.data.certificate.certificate_file_key && !r.data.certificate.offer_letter_file_key);
    const intCertId = r.data.certificate.id;
    r = await req('/api/admin/internship-certificates/' + intCertId + '/certificate', { cookieJar: admin });
    check('MD can download uploaded certificate PDF', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('uploaded certificate test'));
    r = await req('/api/admin/internship-certificates/' + intCertId + '/offer-letter', { cookieJar: admin });
    check('offer letter auto-generates PDF with LSISR reference', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('LSISR2026003'));
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { reference_number: 'LSISR2026003' } });
    check('request-otp accepts reference number', r.status === 200 && r.data.ok && r.data.certificate_number === 'TEST-INT-9001' && r.data.reference_number === 'LSISR2026003');
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { certificate_number: 'test-int-9001' } });
    check('request-otp accepts certificate number case-insensitively', r.status === 200 && r.data.certificate_number === 'TEST-INT-9001');
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { email: 'ref.tester@example.com' } });
    check('request-otp accepts registered email when unique', r.status === 200 && r.data.reference_number === 'LSISR2026003');
    const intForm2 = new FormData();
    intForm2.append('candidate_name', 'Second Tester'); intForm2.append('mobile', '9000000011'); intForm2.append('email', 'ref.tester@example.com'); intForm2.append('program', 'Design Internship'); intForm2.append('status', 'Active');
    r = await req('/api/admin/internship-certificates', { method: 'POST', body: intForm2, cookieJar: admin });
    check('second certificate with same email auto-generates LSISR2026004', r.status === 201 && r.data.certificate.reference_number === 'LSISR2026004');
    const intCertId2 = r.data.certificate.id;
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { email: 'ref.tester@example.com' } });
    check('request-otp by email returns 409 when multiple active certificates match', r.status === 409 && /multiple/i.test(r.data.error || ''));
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { reference_number: 'LSISR2026003' } });
    const demoOtp = r.data.demo_otp;
    r = await req('/api/internship-certificates/verify-otp', { method: 'POST', body: { certificate_number: 'TEST-INT-9001', otp: demoOtp } });
    check('verify-otp returns verified details, LSISR reference and download links', r.status === 200 && r.data.verified && r.data.certificate.reference_number === 'LSISR2026003' && r.data.download_links.certificate && r.data.download_links.offer_letter);
    check('verify-otp reports email delivery status without failing when email is not configured', r.data.emailed === false && r.data.email_status === 'outbox' && typeof r.data.email_message === 'string');
    const certLink = r.data.download_links.certificate;
    const offerLink = r.data.download_links.offer_letter;
    r = await req(certLink);
    check('post-OTP certificate download link serves uploaded PDF', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('uploaded certificate test'));
    r = await req(offerLink);
    check('post-OTP offer letter link serves generated PDF with reference number', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('LSISR2026003'));
    r = await req('/api/internship-certificates/download/not-a-valid-token');
    check('invalid download token is rejected', r.status === 404);
    r = await req('/api/admin/internship-certificates/' + intCertId, { method: 'DELETE', cookieJar: admin });
    r = await req('/api/admin/internship-certificates/' + intCertId2, { method: 'DELETE', cookieJar: admin });

    console.log('\nCertificate release gating & one-time email');
    const gatedForm = new FormData();
    gatedForm.append('reference_number', 'LSISR2026900'); gatedForm.append('certificate_number', 'TEST-INT-9002'); gatedForm.append('candidate_name', 'Gated Tester'); gatedForm.append('mobile', '9000000012'); gatedForm.append('email', 'gated.tester@example.com'); gatedForm.append('program', 'Release Gating Internship'); gatedForm.append('start_date', '2026-06-01'); gatedForm.append('end_date', '2099-12-31'); gatedForm.append('issued_on', '2026-12-05'); gatedForm.append('status', 'Active');
    r = await req('/api/admin/internship-certificates', { method: 'POST', body: gatedForm, cookieJar: admin });
    check('new certificate starts pending approval and locked before completion window', r.status === 201 && r.data.certificate.approval_status === 'pending' && r.data.certificate.eligible === false && r.data.certificate.available_at);
    const gatedId = r.data.certificate.id;
    const gatedRef = r.data.certificate.reference_number;
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { reference_number: gatedRef } });
    check('OTP can still be requested while certificate is not yet eligible', r.status === 200 && r.data.ok && r.data.eligible === false && r.data.approval_status === 'pending' && r.data.demo_otp);
    r = await req('/api/internship-certificates/verify-otp', { method: 'POST', body: { reference_number: gatedRef, otp: r.data.demo_otp } });
    check('verify-otp returns locked status with no download links or email when not eligible', r.status === 200 && r.data.verified === true && r.data.eligible === false && r.data.approval_status === 'pending' && !r.data.download_links && r.data.emailed === false && r.data.email_status === 'not_sent' && Boolean(r.data.available_at));
    r = await req('/api/admin/mails', { cookieJar: admin });
    check('locked certificate verification does not send the certificate email', !r.data.mails.some(m => m.related_type === 'internship_verification' && m.related_id === gatedRef));
    r = await req('/api/admin/internship-certificates/' + gatedId + '/approval', { method: 'POST', body: { decision: 'approve' }, cookieJar: admin });
    check('MD approval immediately unlocks the certificate', r.status === 200 && r.data.certificate.approval_status === 'approved' && r.data.certificate.eligible === true && r.data.certificate.approved_at && r.data.certificate.approved_by_name === 'Raguram SK');
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { reference_number: gatedRef } });
    r = await req('/api/internship-certificates/verify-otp', { method: 'POST', body: { reference_number: gatedRef, otp: r.data.demo_otp } });
    check('MD-approved certificate returns download links and emails on verification', r.status === 200 && r.data.eligible === true && r.data.approval_status === 'approved' && r.data.download_links.certificate && r.data.download_links.offer_letter && r.data.email_status === 'outbox' && r.data.emailed === false);
    r = await req('/api/admin/internship-certificates', { cookieJar: admin });
    const gatedAfterVerify = r.data.certificates.find(c => c.id === gatedId);
    check('failed/outbox email does not set certificate_emailed_at so it can be retried', gatedAfterVerify && !gatedAfterVerify.certificate_emailed_at);
    r = await req('/api/admin/mails', { cookieJar: admin });
    const gatedMails = r.data.mails.filter(m => m.related_type === 'internship_verification' && m.related_id === gatedRef);
    check('certificate email is logged with LSISR reference in subject/body', gatedMails.length === 1 && gatedMails[0].subject.includes(gatedRef) && gatedMails[0].body.includes(gatedRef));
    sqliteRun('UPDATE internship_certificates SET certificate_emailed_at = ? WHERE id = ?', ['2027-01-01T00:00:00.000Z', gatedId]);
    r = await req('/api/internship-certificates/request-otp', { method: 'POST', body: { reference_number: gatedRef } });
    r = await req('/api/internship-certificates/verify-otp', { method: 'POST', body: { reference_number: gatedRef, otp: r.data.demo_otp } });
    check('already-emailed certificate still provides downloads but is not emailed again', r.status === 200 && r.data.eligible === true && r.data.already_emailed === true && r.data.email_status === 'already_sent' && /already emailed/i.test(r.data.email_message || '') && Boolean(r.data.download_links && r.data.download_links.certificate));
    r = await req('/api/admin/mails', { cookieJar: admin });
    check('one-time email flag prevents a second certificate email on later verifications', r.data.mails.filter(m => m.related_type === 'internship_verification' && m.related_id === gatedRef).length === 1);
    r = await req('/api/admin/internship-certificates/' + gatedId + '/approval', { method: 'POST', body: { decision: 'revoke' }, cookieJar: admin });
    check('MD can revoke approval and lock an uncompleted certificate again', r.status === 200 && r.data.certificate.approval_status === 'pending' && r.data.certificate.eligible === false);
    await req('/api/admin/internship-certificates/' + gatedId, { method: 'DELETE', cookieJar: admin });

    console.log('\nCertificates, jobs, team, content');
    r = await req('/api/admin/certificates', { method: 'POST', body: { verification_code: 'TEST-CERT-2026', title: 'Test Certification', authority: 'Test Authority', standard: 'TEST', status: 'Active', sort_order: 9 }, cookieJar: admin });
    check('MD can add a certificate', r.status === 201 && r.data.certificate.verification_code === 'TEST-CERT-2026');
    const certId = r.data.certificate.id;
    r = await req('/api/certificates/verify', { method: 'POST', body: { code: 'TEST-CERT-2026' } });
    check('new certificate verifies publicly', r.status === 200 && r.data.verified === true);
    r = await req('/api/admin/certificates/' + certId, { method: 'PUT', body: { status: 'Suspended' }, cookieJar: admin });
    r = await req('/api/certificates/verify', { method: 'POST', body: { code: 'TEST-CERT-2026' } });
    check('suspended certificate shows as not verified', r.status === 200 && r.data.verified === false && r.data.certificate.status === 'Suspended');
    await req('/api/admin/certificates/' + certId, { method: 'DELETE', cookieJar: admin });
    r = await req('/api/certificates/verify', { method: 'POST', body: { code: 'TEST-CERT-2026' } });
    check('deleted certificate no longer verifies', r.status === 404);

    r = await req('/api/admin/jobs', { method: 'POST', body: { title: 'QA Engineer', type: 'Full-time', department: 'Quality', location: 'Salem', description: 'Test software thoroughly.', status: 'open' }, cookieJar: admin });
    check('MD can create a job opening', r.status === 201 && r.data.job.title === 'QA Engineer');
    const jobId = r.data.job.id;
    r = await req('/api/jobs'); check('new opening appears publicly', r.status === 200 && r.data.jobs.some(j => j.id === jobId));
    await req('/api/admin/jobs/' + jobId, { method: 'PUT', body: { status: 'closed' }, cookieJar: admin });
    r = await req('/api/jobs'); check('closed opening is hidden publicly', r.status === 200 && !r.data.jobs.some(j => j.id === jobId));
    await req('/api/admin/jobs/' + jobId, { method: 'DELETE', cookieJar: admin });

    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const teamForm = new FormData();
    teamForm.append('name', 'Raguram SK'); teamForm.append('title', 'Managing Director'); teamForm.append('bio', 'Updated bio from smoke test.'); teamForm.append('display_order', '1'); teamForm.append('active', '1'); teamForm.append('photo', new Blob([png], { type: 'image/png' }), 'raguram.png');
    r = await req('/api/admin/team/1', { method: 'PUT', body: teamForm, cookieJar: admin });
    check('MD profile and photo can be updated', r.status === 200 && r.data.member.name === 'Raguram SK' && r.data.member.photo_url);
    r = await req('/api/team/1/photo');
    check('public team photo endpoint serves image', r.status === 200 && r.headers.get('content-type') === 'image/png');

    r = await req('/api/admin/content', { cookieJar: admin });
    const content = r.data.content;
    content.home.hero_title = 'Smoke test headline for the digital stack.';
    content.home.hero_highlight = 'digital stack';
    content.services[0].title = 'Custom Software (Smoke Test)';
    r = await req('/api/admin/content', { method: 'PUT', body: { content }, cookieJar: admin });
    check('MD can publish website content', r.status === 200 && r.data.content.home.hero_title === 'Smoke test headline for the digital stack.');
    r = await req('/api/site');
    check('public site reflects published content', r.data.content.home.hero_title.includes('Smoke test') && r.data.content.services[0].title.includes('Smoke Test'));

    console.log('\nDocument upload, approval, download, rejection');
    const docForm = new FormData();
    docForm.append('title', 'Smoke Test Brochure'); docForm.append('category', 'Brochure'); docForm.append('visibility', 'requestable'); docForm.append('description', 'Uploaded by smoke test.'); docForm.append('file', new Blob(['%PDF-1.4\n% smoke brochure\n'], { type: 'application/pdf' }), 'smoke-brochure.pdf');
    r = await req('/api/admin/documents', { method: 'POST', body: docForm, cookieJar: admin });
    check('MD can upload a document', r.status === 201 && r.data.document.title === 'Smoke Test Brochure');
    const docId = r.data.document.id;
    r = await req('/api/documents/public');
    check('uploaded document is listed publicly', r.status === 200 && r.data.documents.some(d => d.id === docId));
    r = await req('/api/admin/download-requests?status=pending', { cookieJar: admin });
    check('pending request appears for approval', r.status === 200 && r.data.requests.length === 1 && r.data.requests[0].reference === reqRef);
    const requestId = r.data.requests[0].id;
    r = await req('/api/admin/download-requests/' + requestId + '/approve', { method: 'POST', body: { max_downloads: 2 }, cookieJar: admin });
    check('MD can approve a request', r.status === 200 && /\/api\/download\//.test(r.data.download_url || ''));
    const downloadUrl = r.data.download_url;
    r = await req('/api/download-requests/status?reference=' + encodeURIComponent(reqRef) + '&email=reviewer@example.com');
    check('approved request exposes download link on status page', r.status === 200 && r.data.status === 'approved' && r.data.downloads_left === 2 && r.data.download_url === downloadUrl);
    r = await req(downloadUrl.replace(BASE, ''));
    check('approved download link serves the file', r.status === 200 && r.headers.get('content-type') === 'application/pdf' && r.text.includes('Company Profile'));
    r = await req('/api/download-requests/status?reference=' + encodeURIComponent(reqRef) + '&email=reviewer@example.com');
    check('download counter decreases after download', r.status === 200 && r.data.downloads_left === 1);

    r = await req('/api/download-requests', { method: 'POST', body: { document_id: docId, name: 'Rejected Person', email: 'rejected@example.com', purpose: 'Cold outreach' } });
    const rejectRef = r.data.reference;
    r = await req('/api/admin/download-requests?status=pending', { cookieJar: admin });
    const pending2 = r.data.requests.find(x => x.reference === rejectRef);
    r = await req('/api/admin/download-requests/' + pending2.id + '/reject', { method: 'POST', body: { reason: 'Not required for this purpose.' }, cookieJar: admin });
    check('MD can reject a request', r.status === 200 && /rejected/i.test(r.data.message));
    r = await req('/api/download-requests/status?reference=' + encodeURIComponent(rejectRef) + '&email=rejected@example.com');
    check('requester sees rejection reason', r.status === 200 && r.data.status === 'rejected' && r.data.rejection_reason === 'Not required for this purpose.');

    r = await req('/api/admin/documents/' + docId + '/download', { cookieJar: admin });
    check('MD can download a document directly', r.status === 200 && r.text.includes('smoke brochure'));
    r = await req('/api/admin/export/leads.csv', { cookieJar: admin });
    check('leads CSV export works', r.status === 200 && r.text.includes(leadRef) && r.headers.get('content-disposition').includes('.csv'));
    r = await req('/api/admin/export/applications.csv', { cookieJar: admin });
    check('applications CSV export works', r.status === 200 && r.text.includes(appRef));
    r = await req('/api/admin/export/visitors.csv', { cookieJar: admin });
    check('visitors CSV export works', r.status === 200 && r.text.includes('/verify'));
    r = await req('/api/admin/backup', { cookieJar: admin });
    check('full JSON backup works', r.status === 200 && r.data.version === 1 && Array.isArray(r.data.data.leads) && r.data.data.leads.length === 1);

    console.log('\nEmail outbox');
    r = await req('/api/admin/mails', { cookieJar: admin });
    check('notification emails are queued in outbox mode', r.status === 200 && r.data.smtp_configured === false && r.data.mails.length >= 5);
    check('lead email is addressed to luxonixstacks@gmail.com', r.data.mails.some(m => m.related_type === 'lead' && m.to_email === 'luxonixstacks@gmail.com' && /New website enquiry/.test(m.subject)));
    check('application email is addressed to luxonixstacks@gmail.com', r.data.mails.some(m => m.related_type === 'application' && m.to_email === 'luxonixstacks@gmail.com'));
    check('approval email is sent to the requester', r.data.mails.some(m => m.to_email === 'reviewer@example.com' && /Approved:/.test(m.subject)));
    check('rejection email is sent to the requester', r.data.mails.some(m => m.to_email === 'rejected@example.com' && /Update on your download request/.test(m.subject)));
    const outboxFiles = fs.existsSync(path.join(STORAGE_DIR, 'outbox')) ? fs.readdirSync(path.join(STORAGE_DIR, 'outbox')) : [];
    check('eml files are written to the storage outbox', outboxFiles.some(f => f.endsWith('.eml')));
    const mailId = r.data.mails[0].id;
    r = await req('/api/admin/mails/' + mailId + '/resend', { method: 'POST', cookieJar: admin });
    check('email resend works in outbox mode', r.status === 200 && r.data.result.status === 'outbox');

    console.log('\nAudit, password, logout');
    r = await req('/api/admin/audit', { cookieJar: admin });
    check('audit trail records MD actions', r.status === 200 && r.data.logs.some(l => l.action === 'download_request_approve') && r.data.logs.some(l => l.action === 'content_update'));
    r = await req('/api/auth/password', { method: 'POST', body: { current_password: 'Anu25@', new_password: 'NewPass123' }, cookieJar: admin });
    check('MD can change own password', r.status === 200 && r.data.ok);
    r = await req('/api/auth/login', { method: 'POST', body: { username: 'partner1', password: 'Anu25@' } });
    check('old password no longer works after change', r.status === 401);
    r = await req('/api/auth/login', { method: 'POST', body: { username: 'partner1', password: 'NewPass123' } });
    check('new password works', r.status === 200);
    r = await req('/api/auth/logout', { method: 'POST', cookieJar: admin });
    check('logout succeeds', r.status === 200);
    r = await req('/api/admin/overview', { cookieJar: admin });
    check('session is invalid after logout', r.status === 401);

    console.log(`\nResult: ${passed} passed, ${failed} failed`);
    if (failed) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exitCode = 1; }
  } catch (err) {
    console.error('\nSmoke test crashed:', err);
    process.exitCode = 1;
  } finally {
    if (child) child.kill('SIGTERM');
    setTimeout(() => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} }, 300);
  }
})();
