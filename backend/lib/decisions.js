'use strict';
const config = require('./config');
const mailer = require('./mailer');
const { COMPANY_NAME, COMPANY_ADDRESS } = require('./templates');

const DECISIONS = ['accepted', 'rejected'];

function normalizeDecision(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (['accept', 'accepted', 'select', 'selected', 'approve', 'approved', 'yes'].includes(raw)) return 'accepted';
  if (['reject', 'rejected', 'decline', 'declined', 'no'].includes(raw)) return 'rejected';
  return '';
}

function isInternshipEnquiry(lead) {
  const service = String(lead.service || '').trim();
  if (service) {
    if (/internship/i.test(service)) return true;
    if (!/^other$/i.test(service)) return false;
  }
  return /internship/i.test(String(lead.message || ''));
}

function leadContext(lead) {
  if (isInternshipEnquiry(lead)) return { label: 'Internship enquiry', detail: lead.service || 'Internship' };
  return { label: 'General enquiry', detail: lead.service || 'General enquiry' };
}

function applicationContext(app) {
  if (app.type === 'internship') return { label: 'Internship application', detail: app.position || 'Internship' };
  return { label: 'Job application', detail: app.position || 'General application' };
}

function buildDecisionEmail({ kind, record, decision, customMessage }) {
  if (!DECISIONS.includes(decision)) throw new Error('Invalid decision.');
  const accepted = decision === 'accepted';
  const reference = record.reference || '';
  const name = record.name || (kind === 'lead' ? 'Enquirer' : 'Candidate');
  const context = kind === 'lead' ? leadContext(record) : applicationContext(record);
  const roleOrService = kind === 'lead' ? (record.service || '') : (record.position || '');
  const custom = String(customMessage || '').trim();

  const subject = kind === 'lead'
    ? `${accepted ? 'Enquiry accepted' : 'Update on your enquiry'} — ${reference} — ${COMPANY_NAME}`
    : `${accepted ? 'Application selected' : 'Application update'} — ${reference} — ${COMPANY_NAME}`;

  const intro = kind === 'lead'
    ? `Thank you for contacting ${COMPANY_NAME} with your ${context.label.toLowerCase()} (${reference}).`
    : `Thank you for applying to ${COMPANY_NAME} for the ${context.label.toLowerCase()} (${reference}).`;

  let defaultBody;
  if (kind === 'lead') {
    defaultBody = accepted
      ? `We are pleased to inform you that we have reviewed your enquiry and would like to take it forward. Our team will contact you shortly to discuss the next steps.`
      : `After careful review of your enquiry, we are unable to take it forward at this time. We appreciate your interest in ${COMPANY_NAME} and encourage you to reach out again in the future if your requirements change.`;
  } else {
    defaultBody = accepted
      ? `We are pleased to inform you that you have been selected for the role of "${roleOrService || context.detail}". Our team will contact you shortly with the next steps and onboarding details.`
      : `After careful review of your application, we regret to inform you that we are unable to move forward with your candidacy for "${roleOrService || context.detail}" at this time. We appreciate your interest in ${COMPANY_NAME} and wish you the best in your career.`;
  }

  const lines = [
    `Hello ${name},`,
    '',
    intro,
    '',
    `Name: ${name}`,
    `Reference number: ${reference}`,
    `${kind === 'lead' ? 'Enquiry type' : 'Application type'}: ${context.label}`,
    `${kind === 'lead' ? 'Service / context' : 'Role / programme'}: ${roleOrService || context.detail || '-'}`,
    `Decision: ${accepted ? (kind === 'lead' ? 'Accepted' : 'Selected') : 'Rejected'}`,
    '',
    custom ? `Message from ${COMPANY_NAME}:\n${custom}` : defaultBody,
    '',
    `If you have any questions, please reply to ${config.mailTo}.`,
    '',
    'Regards,',
    COMPANY_NAME,
    COMPANY_ADDRESS,
    config.siteUrl
  ];
  return { subject, text: lines.join('\n'), accepted, context };
}

async function sendDecisionEmail({ kind, record, decision, customMessage, userName }) {
  const email = buildDecisionEmail({ kind, record, decision, customMessage });
  const relatedType = kind === 'lead' ? 'lead_decision' : 'application_decision';
  const result = await mailer.sendMail({
    to: record.email,
    subject: email.subject,
    text: email.text,
    relatedType,
    relatedId: record.reference || String(record.id)
  });
  const status = (result && result.status) || 'failed';
  return {
    sent: status === 'sent',
    status,
    error: status === 'sent' ? '' : ((result && result.error) || `Email status: ${status}`),
    provider: result && result.provider,
    subject: email.subject,
    body: email.text,
    decisionLabel: email.accepted ? (kind === 'lead' ? 'accepted' : 'selected') : 'rejected',
    decidedByName: userName || ''
  };
}

module.exports = { DECISIONS, normalizeDecision, buildDecisionEmail, sendDecisionEmail };
