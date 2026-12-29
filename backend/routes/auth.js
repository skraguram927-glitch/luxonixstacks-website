'use strict';
const db = require('../lib/db');
const auth = require('../lib/auth');
const { readJson, sendJson, httpError } = require('../lib/http');
const { clean, verifyPassword, hashPassword, nowIso } = require('../lib/utils');

const LOGIN_ALIASES = {
  'partner1': 'partner1', 'partner 1': 'partner1', 'raguram': 'partner1', 'raguram sk': 'partner1',
  'partner2': 'partner2', 'partner 2': 'partner2', 'logeshwaran': 'partner2', 'logeshwaran m': 'partner2',
  'partner3': 'partner3', 'partner 3': 'partner3', 'jeevika': 'partner3', 'jeevika k': 'partner3'
};
const DUMMY_HASH = hashPassword('not-a-real-password');

function publicUser(user) {
  return {
    id: user.id, username: user.username, name: user.name, title: user.title || '',
    bio: user.bio || '', email: user.email || '', department: user.department || '', phone: user.phone || '', role: user.role,
    photo_url: user.photo_key ? `/api/team/${user.id}/photo` : null,
    display_order: user.display_order
  };
}

async function handleAuth(req, res, url) {
  const path = url.pathname;
  const method = req.method;

  if (path === '/api/auth/login' && method === 'POST') {
    const ip = auth.clientIp(req);
    const limit = auth.rateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfter));
      throw httpError(429, 'Too many login attempts. Please try again later.');
    }
    const body = await readJson(req);
    const identifier = clean(body.username, 120).toLowerCase();
    const password = String(body.password || '');
    if (!identifier || !password) throw httpError(400, 'Login ID and password are required.');
    const username = LOGIN_ALIASES[identifier] || identifier;
    const user = await db.get('SELECT * FROM users WHERE lower(username) = ? OR lower(email) = ? LIMIT 1', [username, identifier]);
    const ok = user ? verifyPassword(password, user.password_hash) : verifyPassword(password, DUMMY_HASH) && false;
    if (!user || !ok || !Number(user.active)) {
      await auth.logAudit(null, 'login_failed', 'user', '', { identifier }, req);
      throw httpError(401, 'Invalid login ID or password.');
    }
    await auth.createSession(user, req, res);
    await auth.logAudit(user, 'login', 'user', user.id, {}, req);
    return sendJson(res, 200, { ok: true, user: publicUser(user) });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const user = await auth.currentUser(req);
    await auth.destroySession(req, res);
    if (user) await auth.logAudit(user, 'logout', 'user', user.id, {}, req);
    return sendJson(res, 200, { ok: true });
  }

  if (path === '/api/auth/me' && method === 'GET') {
    const user = await auth.currentUser(req);
    if (!user) return sendJson(res, 200, { authenticated: false, user: null });
    return sendJson(res, 200, { authenticated: true, user: publicUser(user) });
  }

  if (path === '/api/auth/profile' && method === 'PUT') {
    const user = await auth.currentUser(req);
    if (!user) throw httpError(401, 'Please sign in.');
    const body = await readJson(req);
    const name = clean(body.name, 160);
    const title = clean(body.title, 160);
    const bio = clean(body.bio, 1200);
    if (name.length < 2) throw httpError(400, 'Name is required.');
    await db.run('UPDATE users SET name = ?, title = ?, bio = ?, updated_at = ? WHERE id = ?', [name, title, bio, nowIso(), user.id]);
    await auth.logAudit(user, 'profile_update', 'user', user.id, { name, title }, req);
    const updated = await db.get('SELECT * FROM users WHERE id = ?', [user.id]);
    return sendJson(res, 200, { ok: true, user: publicUser(updated) });
  }

  if (path === '/api/auth/password' && method === 'POST') {
    const user = await auth.currentUser(req);
    if (!user) throw httpError(401, 'Please sign in.');
    const body = await readJson(req);
    const current = String(body.current_password || '');
    const next = String(body.new_password || '');
    if (!verifyPassword(current, user.password_hash || '')) {
      const row = await db.get('SELECT password_hash FROM users WHERE id = ?', [user.id]);
      if (!verifyPassword(current, row.password_hash)) throw httpError(400, 'Current password is incorrect.');
    }
    if (next.length < 8 || next.length > 128) throw httpError(400, 'New password must be between 8 and 128 characters.');
    if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) throw httpError(400, 'New password must include at least one letter and one number.');
    if (next === current) throw httpError(400, 'New password must be different from the current password.');
    await db.run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [hashPassword(next), nowIso(), user.id]);
    await db.run('DELETE FROM sessions WHERE user_id = ?', [user.id]);
    const fresh = await db.get('SELECT * FROM users WHERE id = ?', [user.id]);
    await auth.createSession(fresh, req, res);
    await auth.logAudit(user, 'password_change', 'user', user.id, {}, req);
    return sendJson(res, 200, { ok: true, message: 'Password updated. Other sessions have been signed out.' });
  }

  return false;
}

module.exports = { handleAuth, publicUser };
