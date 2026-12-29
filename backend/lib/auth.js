'use strict';
const crypto = require('crypto');
const config = require('./config');
const db = require('./db');
const { parseCookies, sha256, nowIso } = require('./utils');

const COOKIE = 'lxs_session';
const attempts = new Map();

function clientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return (req.socket && req.socket.remoteAddress) || '';
}

function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const item = attempts.get(key);
  if (!item || item.reset <= now) {
    attempts.set(key, { count: 1, reset: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }
  item.count += 1;
  if (item.count > limit) return { allowed: false, retryAfter: Math.ceil((item.reset - now) / 1000) };
  return { allowed: true, retryAfter: 0 };
}
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.reset <= now) attempts.delete(key);
}, 60000).unref();

function setSessionCookie(res, token, maxAgeSeconds) {
  const parts = [
    `${COOKIE}=${encodeURIComponent(token)}`,
    'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSeconds}`
  ];
  if (config.isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}
function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${config.isProd ? '; Secure' : ''}`);
}

async function createSession(user, req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + config.sessionHours * 3600 * 1000).toISOString();
  await db.run(
    'INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [sha256(token), user.id, expiresAt, clientIp(req).slice(0, 80), String(req.headers['user-agent'] || '').slice(0, 500), nowIso()]
  );
  setSessionCookie(res, token, config.sessionHours * 3600);
  db.run('DELETE FROM sessions WHERE expires_at < ?', [nowIso()]).catch(() => {});
  return token;
}

async function destroySession(req, res) {
  const token = parseCookies(req)[COOKIE];
  if (token) await db.run('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)]);
  clearSessionCookie(res);
}

async function currentUser(req) {
  if (req._user !== undefined) return req._user;
  const token = parseCookies(req)[COOKIE];
  if (!token) { req._user = null; return null; }
  const row = await db.get(
    `SELECT u.id, u.username, u.name, u.title, u.bio, u.photo_key, u.email, u.department, u.phone, u.role, u.display_order, u.active
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
    [sha256(token), nowIso()]
  );
  req._user = row || null;
  return req._user;
}

async function logAudit(user, action, entity, entityId, details, req) {
  try {
    await db.run(
      'INSERT INTO audit_logs (user_id, user_name, action, entity, entity_id, details, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [user ? user.id : null, user ? user.name : 'system', action, entity || '', String(entityId || ''), typeof details === 'string' ? details : JSON.stringify(details || {}), clientIp(req).slice(0, 80), nowIso()]
    );
  } catch (e) { console.error('Audit log failed:', e.message); }
}

module.exports = { COOKIE, clientIp, rateLimit, createSession, destroySession, currentUser, logAudit, setSessionCookie, clearSessionCookie };
