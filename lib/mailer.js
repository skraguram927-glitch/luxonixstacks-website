'use strict';
const net = require('net');
const tls = require('tls');
const crypto = require('crypto');
const config = require('./config');
const db = require('./db');
const storage = require('./storage');
const { nowIso, clean } = require('./utils');

function encodeHeader(value) {
  const s = String(value || '').replace(/[\r\n]+/g, ' ');
  return /^[\x20-\x7E]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
}
function addressOf(value) {
  const m = /<([^>]+)>/.exec(String(value || ''));
  return (m ? m[1] : String(value || '')).trim();
}
function base64Lines(buffer) {
  return Buffer.from(buffer).toString('base64').replace(/.{1,76}/g, '$&\r\n');
}
function buildMessage({ from, to, subject, text, attachments }) {
  const domain = addressOf(from).split('@')[1] || 'localhost';
  const list = Array.isArray(attachments) ? attachments.filter(a => a && a.content) : [];
  const headers = [
    `From: ${encodeHeader(from)}`,
    `To: ${encodeHeader(to)}`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomBytes(12).toString('hex')}@${domain}>`,
    'MIME-Version: 1.0'
  ];
  if (!list.length) {
    return headers.concat([
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      base64Lines(Buffer.from(String(text || ''), 'utf8'))
    ]).join('\r\n');
  }
  const boundary = `lxs-${crypto.randomBytes(12).toString('hex')}`;
  const parts = [
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(Buffer.from(String(text || ''), 'utf8'))
  ];
  for (const attachment of list) {
    const fileName = String(attachment.filename || 'attachment.pdf').replace(/[\r\n"\\]/g, '_');
    const mime = attachment.contentType || attachment.mime || 'application/octet-stream';
    parts.push(
      `--${boundary}`,
      `Content-Type: ${mime}; name="${fileName}"`,
      `Content-Disposition: attachment; filename="${fileName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      base64Lines(attachment.content)
    );
  }
  parts.push(`--${boundary}--`);
  return headers.concat([
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    parts.join('\r\n')
  ]).join('\r\n');
}

function smtpSend({ host, port, secure, user, pass, from, to, subject, text, attachments }) {
  return new Promise((resolve, reject) => {
    const socketState = { socket: null, buffer: '', waiter: null, closed: false };
    let settled = false;
    const timer = setTimeout(() => finish(new Error('SMTP connection timed out.')), 20000);
    function finish(err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { if (socketState.socket) socketState.socket.destroy(); } catch {}
      err ? reject(err) : resolve();
    }
    function attach(sock) {
      socketState.socket = sock;
      socketState.buffer = '';
      sock.setEncoding('utf8');
      sock.on('data', chunk => {
        socketState.buffer += chunk;
        drain();
      });
      sock.on('error', finish);
      sock.on('close', () => { socketState.closed = true; if (!settled) finish(new Error('SMTP connection closed unexpectedly.')); });
    }
    function drain() {
      if (!socketState.waiter) return;
      const lines = socketState.buffer.split('\r\n');
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i])) {
          const response = lines.slice(0, i + 1).join('\r\n');
          socketState.buffer = lines.slice(i + 1).join('\r\n');
          const waiter = socketState.waiter;
          socketState.waiter = null;
          waiter.resolve(response);
          return;
        }
      }
    }
    function readResponse() {
      return new Promise((resolve, reject) => {
        socketState.waiter = { resolve, reject };
        drain();
      });
    }
    function write(data) {
      return new Promise((resolve, reject) => {
        socketState.socket.write(data, err => err ? reject(err) : resolve());
      });
    }
    function expect(response, codes, step) {
      const code = Number(String(response).slice(0, 3));
      if (!codes.includes(code)) throw new Error(`SMTP ${step} failed: ${String(response).split('\r\n')[0]}`);
      return response;
    }
    async function run() {
      let greeting = await readResponse();
      expect(greeting, [220], 'greeting');
      let ehlo = await command('EHLO luxonixstacks.local');
      expect(ehlo, [250], 'EHLO');
      if (!secure && /STARTTLS/i.test(ehlo)) {
        expect(await command('STARTTLS'), [220], 'STARTTLS');
        await new Promise((resolve, reject) => {
          const upgraded = tls.connect({ socket: socketState.socket, servername: host }, () => resolve());
          upgraded.once('error', reject);
          socketState.socket.removeAllListeners('data');
          socketState.socket.removeAllListeners('close');
          socketState.socket.removeAllListeners('error');
          attach(upgraded);
        });
        ehlo = await command('EHLO luxonixstacks.local');
        expect(ehlo, [250], 'EHLO after STARTTLS');
      }
      if (user && pass) {
        expect(await command('AUTH LOGIN'), [334], 'AUTH LOGIN');
        expect(await command(Buffer.from(user, 'utf8').toString('base64')), [334], 'username');
        expect(await command(Buffer.from(pass, 'utf8').toString('base64')), [235], 'password');
      }
      expect(await command(`MAIL FROM:<${addressOf(from)}>`), [250], 'MAIL FROM');
      expect(await command(`RCPT TO:<${addressOf(to)}>`), [250, 251], 'RCPT TO');
      expect(await command('DATA'), [354], 'DATA');
      const message = buildMessage({ from, to, subject, text, attachments });
      socketState.waiter = null;
      await write(message + '\r\n.\r\n');
      expect(await readResponse(), [250], 'message delivery');
      try { await command('QUIT'); } catch {}
      finish();
    }
    function command(line) {
      return write(line + '\r\n').then(readResponse);
    }
    const onConnect = () => attach(secure
      ? tls.connect({ host, port, servername: host })
      : net.connect({ host, port }));
    if (secure) {
      const sock = tls.connect({ host, port, servername: host });
      attach(sock);
    } else {
      attach(net.connect({ host, port }));
    }
    run().catch(finish);
  });
}

async function deliver(mailId, mail) {
  const from = config.mailFrom;
  const to = mail.to;
  const attachments = Array.isArray(mail.attachments) ? mail.attachments : [];
  if (config.resend && config.resend.apiKey) {
    try {
      const payload = { from: config.resend.from, to: mail.to, subject: mail.subject, text: mail.body };
      if (attachments.length) {
        payload.attachments = attachments.map(a => ({
          filename: String(a.filename || 'attachment.pdf'),
          content: Buffer.from(a.content).toString('base64'),
          content_type: a.contentType || a.mime || 'application/octet-stream'
        }));
      }
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.resend.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const text = await response.text();
      if (!response.ok) throw new Error(`Resend HTTP ${response.status}: ${text.slice(0, 500)}`);
      await db.run('UPDATE mails SET status = ?, error = ?, sent_at = ? WHERE id = ?', ['sent', '', nowIso(), mailId]);
      return { status: 'sent', provider: 'resend' };
    } catch (err) {
      const message = String(err.message || err).slice(0, 1000);
      await db.run('UPDATE mails SET status = ?, error = ? WHERE id = ?', ['failed', message, mailId]);
      return { status: 'failed', error: message };
    }
  }
  if (!config.smtp.pass) {
    const note = 'SMTP_PASS is not configured; saved to outbox only.';
    await db.run('UPDATE mails SET status = ?, error = ? WHERE id = ?', ['outbox', note, mailId]);
    return { status: 'outbox', error: note };
  }
  try {
    await smtpSend({
      host: config.smtp.host, port: config.smtp.port, secure: config.smtp.secure,
      user: config.smtp.user, pass: config.smtp.pass, from, to,
      subject: mail.subject, text: mail.body, attachments
    });
    await db.run('UPDATE mails SET status = ?, error = ?, sent_at = ? WHERE id = ?', ['sent', '', nowIso(), mailId]);
    return { status: 'sent' };
  } catch (err) {
    const message = String(err.message || err).slice(0, 1000);
    await db.run('UPDATE mails SET status = ?, error = ? WHERE id = ?', ['failed', message, mailId]);
    return { status: 'failed', error: message };
  }
}

async function sendMail({ to, subject, text, attachments = [], relatedType = '', relatedId = '' }) {
  const createdAt = nowIso();
  const safeTo = clean(to || config.mailTo, 190);
  const safeSubject = clean(subject, 300);
  const safeBody = String(text || '').slice(0, 100000);
  const safeAttachments = (Array.isArray(attachments) ? attachments : [])
    .filter(a => a && a.content)
    .map(a => ({
      filename: String(a.filename || 'attachment.pdf').replace(/[^A-Za-z0-9._-]/g, '_').slice(-120) || 'attachment.pdf',
      contentType: a.contentType || a.mime || 'application/octet-stream',
      content: Buffer.isBuffer(a.content) ? a.content : Buffer.from(String(a.content), 'utf8')
    }));
  const result = await db.run(
    'INSERT INTO mails (to_email, subject, body, status, error, related_type, related_id, created_at, sent_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [safeTo, safeSubject, safeBody, 'queued', '', clean(relatedType, 60), clean(relatedId, 80), createdAt, '']
  );
  const id = result.lastInsertRowid;
  try {
    const eml = buildMessage({ from: config.mailFrom, to: safeTo, subject: safeSubject, text: safeBody, attachments: safeAttachments });
    await storage.put(`outbox/${Date.now()}-${id}.eml`, Buffer.from(eml, 'latin1'), 'message/rfc822');
  } catch (e) { console.error('Outbox write failed:', e.message); }
  return deliver(id, { to: safeTo, subject: safeSubject, body: safeBody, attachments: safeAttachments });
}

async function notifyAdmin(subject, text, relatedType, relatedId) {
  return sendMail({ to: config.mailTo, subject, text, relatedType, relatedId });
}

function maskEmail(email) {
  const value = String(email || '').trim();
  const at = value.lastIndexOf('@');
  if (at <= 0 || at === value.length - 1) return '******';
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(3, Math.min(6, local.length - visible.length)))}@${domain}`;
}

module.exports = { sendMail, notifyAdmin, maskEmail };
