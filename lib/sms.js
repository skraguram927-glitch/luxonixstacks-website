'use strict';
const config = require('./config');

function digits(value) {
  return String(value || '').replace(/[^0-9]/g, '');
}

// Normalise Indian mobile numbers to +91XXXXXXXXXX. Accepts 10-digit numbers,
// 91XXXXXXXXXX and +91 XXXXXXXXXX.
function normalizeMobile(value) {
  let d = digits(value);
  if (d.length === 10) d = '91' + d;
  else if (d.length === 11 && d.startsWith('0')) d = '91' + d.slice(1);
  if (d.length === 12 && d.startsWith('91')) return '+91' + d.slice(2);
  return '';
}

function maskMobile(value) {
  const n = normalizeMobile(value);
  if (!n) return '******';
  return '******' + n.slice(-4);
}

function provider() {
  const p = String(process.env.SMS_PROVIDER || '').trim().toLowerCase();
  if (p === 'demo') return 'demo';
  if (p === 'msg91' || p === 'twilio') return p;
  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) return 'msg91';
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && (process.env.TWILIO_FROM || process.env.TWILIO_MESSAGING_SERVICE_SID)) return 'twilio';
  return 'demo';
}

function isDemo() { return provider() === 'demo'; }

function otpMessage(otp) {
  return `${otp} is your Luxonixstacks internship certificate verification OTP. It is valid for 10 minutes. Do not share it with anyone.`;
}

async function sendViaMsg91(mobile, otp) {
  const authKey = process.env.MSG91_AUTH_KEY || '';
  const templateId = process.env.MSG91_TEMPLATE_ID || '';
  if (!authKey || !templateId) throw new Error('MSG91_AUTH_KEY and MSG91_TEMPLATE_ID are required for MSG91 SMS.');
  const payload = {
    template_id: templateId,
    sender: process.env.MSG91_SENDER_ID || 'LUXONX',
    short_url: '0',
    recipients: [{ mobiles: digits(mobile), otp, OTP: otp }]
  };
  const res = await fetch('https://control.msg91.com/api/v5/flow/', {
    method: 'POST',
    headers: { authkey: authKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000)
  });
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch (e) {}
  if (!res.ok || (data && data.type && String(data.type).toLowerCase() === 'error')) {
    throw new Error((data && (data.message || data.error)) || `MSG91 SMS failed (${res.status}).`);
  }
  return { provider: 'msg91', response: data || text };
}

async function sendViaTwilio(mobile, otp) {
  const sid = process.env.TWILIO_ACCOUNT_SID || '';
  const token = process.env.TWILIO_AUTH_TOKEN || '';
  const from = process.env.TWILIO_FROM || '';
  const messagingService = process.env.TWILIO_MESSAGING_SERVICE_SID || '';
  if (!sid || !token || (!from && !messagingService)) throw new Error('TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM (or TWILIO_MESSAGING_SERVICE_SID) are required for Twilio SMS.');
  const form = new URLSearchParams();
  form.set('To', mobile);
  form.set('Body', otpMessage(otp));
  if (messagingService) form.set('MessagingServiceSid', messagingService);
  else form.set('From', from);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json'
    },
    body: form.toString(),
    signal: AbortSignal.timeout(12000)
  });
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch (e) {}
  if (!res.ok) throw new Error((data && (data.message || data.error_message)) || `Twilio SMS failed (${res.status}).`);
  return { provider: 'twilio', response: data || text };
}

// Sends an OTP to a registered candidate mobile. In demo mode (no SMS provider
// configured) nothing is sent; the caller receives demo=true and can show the
// OTP on screen for preview/testing only.
async function sendOtp(mobile, otp) {
  const normalised = normalizeMobile(mobile);
  if (!normalised) throw new Error('A valid registered mobile number is required.');
  const p = provider();
  if (p === 'demo') return { sent: false, demo: true, provider: 'demo', mobile: normalised };
  try {
    const result = p === 'msg91' ? await sendViaMsg91(normalised, otp) : await sendViaTwilio(normalised, otp);
    return { sent: true, demo: false, provider: p, mobile: normalised, response: result.response };
  } catch (err) {
    const e = new Error(err.message || 'SMS gateway request failed.');
    e.provider = p;
    throw e;
  }
}

module.exports = { provider, isDemo, normalizeMobile, maskMobile, sendOtp, otpMessage };
