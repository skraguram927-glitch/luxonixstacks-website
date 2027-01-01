'use strict';
/* Focused tests for MD decision emails/logging and certificate/offer-letter template rendering + fallback. */
const fs = require('fs');
const os = require('os');
const path = require('path');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'lxs-feature-'));
process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_FILE = path.join(TMP, 'test.sqlite');
process.env.STORAGE_DRIVER = 'local';
process.env.STORAGE_DIR = path.join(TMP, 'storage');
process.env.SMTP_PASS = '';
process.env.SMTP_USER = '';
process.env.RESEND_API_KEY = '';
process.env.MAIL_TO = 'luxonixstacks@gmail.com';
process.env.SITE_URL = 'http://localhost:3000';

const db = require('../backend/lib/db');
const templates = require('../backend/lib/templates');
const decisions = require('../backend/lib/decisions');

let passed = 0, failed = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; failures.push(name + (extra ? ` — ${extra}` : '')); console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
}

(async () => {
  try {
    await db.init();
    console.log('\nTemplate validation & safe rendering');
    check('empty template is rejected', !templates.validateTemplateContent('   ').valid);
    check('template without placeholders is rejected', !templates.validateTemplateContent('<p>Static layout only</p>').valid);
    check('template with unknown placeholders only is rejected', !templates.validateTemplateContent('<p>{{unknown_value}}</p>').valid);
    check('template with recognised placeholder is accepted', templates.validateTemplateContent('<p>{{candidate_name}} {{reference_number}}</p>').valid);
    check('HTML escaping encodes angle brackets and quotes', templates.escapeHtml('<img src=x onerror="1">') === '&lt;img src=x onerror=&quot;1&quot;&gt;');

    const sample = {
      candidate_name: 'Asha R <script>alert(1)</script>', certificate_number: 'LXS-INT-2026-0100', reference_number: 'LSISR2026001',
      program: 'Full Stack Web Development Internship', start_date: '2026-06-01', end_date: '2026-11-30', issued_on: '2026-12-05',
      email: 'asha@example.com', mobile: '9342320225', status: 'Active'
    };
    const values = templates.buildValues('certificate', sample);
    const rendered = templates.renderTemplateText(
      '<h1>{{certificate_title}}</h1><script>process.exit(1)</script><p>Hello {{candidate_name}}</p><p>Ref {{reference_number}} {{unknown_placeholder}}</p>',
      values, true
    );
    check('rendered template includes placeholder values', rendered.includes('Hello Asha R') && rendered.includes('LSISR2026001'));
    check('rendered template strips script blocks and unknown placeholders', !/process\.exit|alert\(1\)|unknown_placeholder/.test(rendered));
    check('custom offer letter placeholder uses programme and dates', templates.renderTemplateText('<p>{{offer_letter_content}}</p>', templates.buildValues('offer_letter', sample), true).includes('Full Stack Web Development Internship'));

    console.log('\nTemplate storage, generation & fallback');
    const defaultDoc = await templates.generateDocument('certificate', sample);
    check('default certificate template generates a PDF with reference and candidate name', defaultDoc.source === 'default' && defaultDoc.buffer.slice(0, 5).toString() === '%PDF-' && defaultDoc.buffer.toString('latin1').includes('LSISR2026001') && defaultDoc.buffer.toString('latin1').includes('Asha R'));

    const customHtml = '<html><body><h1>Custom Certificate Layout</h1><p>Candidate: {{candidate_name}}</p><p>Reference: {{reference_number}} / {{certificate_number}}</p><p>Programme: {{program}}</p><p>Issued: {{issued_on}}</p><p>{{company_name}} — {{company_address}}</p></body></html>';
    await templates.saveTemplate('certificate', { content: customHtml, fileName: 'custom-cert.html', mime: 'text/html', userId: 1, userName: 'Test MD' });
    const uploadedDoc = await templates.generateDocument('certificate', sample);
    const uploadedPdfText = uploadedDoc.buffer.toString('latin1');
    check('uploaded certificate template is used for generated PDFs', uploadedDoc.source === 'uploaded' && uploadedPdfText.includes('Custom Certificate Layout') && uploadedPdfText.includes('LSISR2026001') && uploadedPdfText.includes('Full Stack Web Development Internship'));
    const statuses = await templates.templateStatuses();
    const certStatus = statuses.find(t => t.key === 'certificate');
    check('template status reports uploaded source and metadata', certStatus.source === 'uploaded' && certStatus.file_name === 'custom-cert.html' && certStatus.valid === true);

    // Simulate a corrupt/legacy stored template that bypassed upload validation.
    await db.run("UPDATE document_templates SET content = '<p>No placeholders here</p>' WHERE template_key = 'certificate'");
    const fallbackDoc = await templates.generateDocument('certificate', sample);
    const fallbackText = fallbackDoc.buffer.toString('latin1');
    check('invalid stored template falls back safely to default with a warning', fallbackDoc.source === 'default' && /invalid/i.test(fallbackDoc.warning || '') && fallbackText.includes('Internship Certificate') && fallbackText.includes('LSISR2026001'));
    const invalidStatus = (await templates.templateStatuses()).find(t => t.key === 'certificate');
    check('template status reports invalid stored template warning', invalidStatus.valid === false && /invalid/i.test(invalidStatus.warning || ''));

    await templates.removeTemplate('certificate');
    const resetDoc = await templates.generateDocument('certificate', sample);
    check('removing uploaded template restores default template', resetDoc.source === 'default');

    console.log('\nDecision email building & logging');
    const lead = {
      id: 101, reference: 'ENQ-20260101-ABCD', name: 'Priya Sharma', email: 'priya@example.com',
      service: 'Internship', message: 'I would like to apply for an internship.'
    };
    const built = decisions.buildDecisionEmail({ kind: 'lead', record: lead, decision: 'accepted', customMessage: 'Please call us on Monday.' });
    check('lead accept email has clear subject, name, reference, internship context and custom reply', /Enquiry accepted/.test(built.subject) && built.subject.includes(lead.reference) && built.text.includes('Priya Sharma') && built.text.includes('Internship enquiry') && built.text.includes('Please call us on Monday.') && built.text.includes('Luxonixstacks LLP'));
    const builtReject = decisions.buildDecisionEmail({ kind: 'lead', record: { ...lead, service: 'Cloud & DevOps' }, decision: 'rejected', customMessage: '' });
    check('lead reject email uses default rejection wording when no custom message', /unable to take it forward/.test(builtReject.text) && builtReject.text.includes('General enquiry'));

    const app = {
      id: 202, reference: 'APP-20260101-WXYZ', name: 'Arun Kumar', email: 'arun@example.com',
      type: 'internship', position: 'Full Stack Intern', qualification: 'B.E. CSE', experience: 'Fresher'
    };
    const appBuilt = decisions.buildDecisionEmail({ kind: 'application', record: app, decision: 'accepted', customMessage: '' });
    check('application selection email includes role, reference and company signature', /Application selected/.test(appBuilt.subject) && appBuilt.text.includes('Arun Kumar') && appBuilt.text.includes('Full Stack Intern') && appBuilt.text.includes('Internship application') && appBuilt.text.includes('Luxonixstacks LLP'));

    const sendResult = await decisions.sendDecisionEmail({ kind: 'lead', record: lead, decision: 'accepted', customMessage: 'Custom reply text', userName: 'Raguram SK' });
    check('decision email returns delivery status and is saved to outbox when mail is not configured', sendResult.sent === false && sendResult.status === 'outbox' && /outbox|SMTP_PASS/i.test(sendResult.error || ''));
    const mailRow = await db.get("SELECT * FROM mails WHERE related_type = 'lead_decision' AND related_id = ? ORDER BY id DESC LIMIT 1", [lead.reference]);
    check('decision email is logged in mails table with recipient, subject and body', Boolean(mailRow) && mailRow.to_email === 'priya@example.com' && /Enquiry accepted/.test(mailRow.subject) && mailRow.body.includes('Custom reply text') && mailRow.body.includes('LSISR') === false && mailRow.body.includes(lead.reference));
    check('mail row records outbox status and error detail', mailRow.status === 'outbox' && /SMTP_PASS|outbox/i.test(mailRow.error || ''));

    const appSend = await decisions.sendDecisionEmail({ kind: 'application', record: app, decision: 'rejected', customMessage: '', userName: 'Raguram SK' });
    const appMailRow = await db.get("SELECT * FROM mails WHERE related_type = 'application_decision' AND related_id = ? ORDER BY id DESC LIMIT 1", [app.reference]);
    check('application decision email is logged with rejected status and role context', appSend.status === 'outbox' && Boolean(appMailRow) && appMailRow.to_email === 'arun@example.com' && /Application update/.test(appMailRow.subject) && appMailRow.body.includes('Full Stack Intern'));

    console.log(`\nFeature result: ${passed} passed, ${failed} failed`);
    if (failed) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exitCode = 1; }
  } catch (err) {
    console.error('\nFeature test crashed:', err);
    process.exitCode = 1;
  } finally {
    await db.close().catch(() => {});
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  }
})();
