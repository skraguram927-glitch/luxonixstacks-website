'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const config = require('./lib/config');
const db = require('./lib/db');
const { seedDatabase } = require('./lib/seed');
const { syncFromDataDir } = require('./lib/cert-import');
const { handlePublic } = require('./routes/public');
const { handleAuth } = require('./routes/auth');
const { handleAdmin } = require('./routes/admin');
const { sendJson, sendText, httpError } = require('./lib/http');
const { escapeHtml } = require('./lib/utils');

const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json; charset=utf-8'
};
const PAGES = { '/': 'index.html', '/verify': 'verify.html', '/careers': 'careers.html', '/documents': 'documents.html', '/portal': 'portal.html' };

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'",
    "img-src 'self' data: https:", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:", "script-src 'self'", "connect-src 'self'",
    "frame-src https://www.google.com https://maps.google.com", "object-src 'none'"
  ].join('; '));
  if (config.isProd) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

function requestHost(req) {
  const forwarded = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
  const direct = String(req.headers.host || '').trim().toLowerCase();
  return forwarded || direct;
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  let parsed;
  try { parsed = new URL(origin); } catch { return false; }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  const allowed = new Set();
  const addHost = (value) => {
    if (!value) return;
    const host = String(value).split(',')[0].trim().toLowerCase();
    if (host) allowed.add(host);
  };
  addHost(req.headers['x-forwarded-host']);
  addHost(req.headers.host);
  try { addHost(new URL(config.siteUrl).host); } catch {}
  if (config.canonicalHost) {
    addHost(config.canonicalHost);
    const bare = config.canonicalHost.replace(/^www\./, '');
    addHost(bare);
    addHost('www.' + bare);
  }
  for (const host of [
    'luxonixstacks.in',
    'www.luxonixstacks.in',
    'luxonixstacks-website4.vercel.app',
    'luxonixstacks-website4-9zh9.vercel.app',
    'luxonixstacks-website-1.onrender.com'
  ]) addHost(host);
  for (const raw of String(process.env.ALLOWED_ORIGINS || '').split(',')) {
    const item = raw.trim();
    if (!item) continue;
    try { addHost(new URL(item).host); } catch { addHost(item); }
  }
  return allowed.has(parsed.host.toLowerCase());
}

function serveStatic(req, res, pathname) {
  let rel = pathname;
  if (PAGES[rel]) rel = '/' + PAGES[rel];
  if (rel === '/index.html' || rel === '/verify.html' || rel === '/careers.html' || rel === '/documents.html' || rel === '/portal.html') {
    // canonical page files
  } else if (!rel.startsWith('/assets/') && !rel.startsWith('/css/') && !rel.startsWith('/js/') && rel !== '/manifest.webmanifest' && rel !== '/sw.js') {
    return false;
  }
  let decoded;
  try { decoded = decodeURIComponent(rel); } catch { return false; }
  if (decoded.includes('\0') || decoded.includes('..')) return false;
  const file = path.resolve(PUBLIC_DIR, '.' + decoded);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return false;
  let stat;
  try { stat = fs.statSync(file); } catch { return false; }
  if (!stat.isFile()) return false;
  const ext = path.extname(file).toLowerCase();
  const isHtml = ext === '.html';
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': body.length,
    'Cache-Control': isHtml ? 'no-cache' : (ext === '.css' || ext === '.js' ? 'public, max-age=300' : 'public, max-age=86400')
  });
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}

function downloadErrorPage(res, status, message) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Download unavailable — Luxonixstacks</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#05070d;color:#e8eefc;font-family:system-ui,sans-serif;padding:24px}.card{max-width:560px;background:#0c1220;border:1px solid #1e2b45;border-radius:20px;padding:36px;text-align:center}h1{font-size:24px;margin:0 0 12px}p{color:#94a3b8;line-height:1.6;margin:0 0 22px}a{display:inline-block;background:#22d3ee;color:#04121a;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px}</style></head><body><div class="card"><h1>Download unavailable</h1><p>${escapeHtml(message)}</p><a href="/documents">Request a new download</a></div></body></html>`;
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(html), 'Cache-Control': 'no-store' });
  res.end(html);
}

async function handle(req, res) {
  securityHeaders(res);
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/api/outbound-ip' && req.method === 'GET') {
    try { const r = await fetch('https://api.ipify.org?format=json'); return sendJson(res, 200, await r.json()); }
    catch (e) { return sendJson(res, 500, { ok: false, error: e.message }); }
  }

  if (config.canonicalHost && !pathname.startsWith('/api/') && (req.method === 'GET' || req.method === 'HEAD')) {
    const host = requestHost(req).replace(/:\d+$/, '');
    if (host && host !== config.canonicalHost) {
      const location = `https://${config.canonicalHost}${req.url || '/'}`;
      res.writeHead(301, { Location: location, 'Content-Length': 0 });
      return res.end();
    }
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { Allow: 'GET, POST, PUT, PATCH, DELETE, OPTIONS' });
    return res.end();
  }

  if (pathname.startsWith('/api/')) {
    if (!['GET', 'HEAD'].includes(req.method) && !sameOrigin(req)) throw httpError(403, 'Cross-origin request blocked.');
    let handled = false;
    if (pathname.startsWith('/api/auth/')) handled = await handleAuth(req, res, url);
    else if (pathname.startsWith('/api/admin/')) { await handleAdmin(req, res, url); handled = true; }
    else handled = await handlePublic(req, res, url);
    if (!handled) throw httpError(404, 'API endpoint not found.');
    return;
  }

  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end('Method not allowed');
  }
  if (pathname === '/robots.txt') {
    return sendText(res, 200, `User-agent: *\nAllow: /\nDisallow: /portal\nDisallow: /api/\nSitemap: ${config.siteUrl}/sitemap.xml\n`, 'text/plain; charset=utf-8', { 'Cache-Control': 'public, max-age=3600' });
  }
  if (pathname === '/sitemap.xml') {
    const urls = ['/', '/verify', '/careers', '/documents'].map(p => `  <url><loc>${config.siteUrl}${p}</loc><changefreq>weekly</changefreq><priority>${p === '/' ? '1.0' : '0.8'}</priority></url>`).join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
    return sendText(res, 200, xml, 'application/xml; charset=utf-8', { 'Cache-Control': 'public, max-age=3600' });
  }
  if (serveStatic(req, res, pathname)) return;
  const notFound = path.join(PUBLIC_DIR, '404.html');
  if (fs.existsSync(notFound)) {
    const body = fs.readFileSync(notFound);
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-cache' });
    return res.end(req.method === 'HEAD' ? undefined : body);
  }
  sendText(res, 404, 'Not found');
}

let initPromise = null;
function init() {
  if (!initPromise) {
    initPromise = (async () => {
      await db.init();
      await seedDatabase();
      await syncFromDataDir(true).catch(() => {});
    })().catch(err => { initPromise = null; throw err; });
  }
  return initPromise;
}

async function start() {
  await init();
  setInterval(() => { syncFromDataDir(false).catch(() => {}); }, 15000).unref();
  const server = http.createServer((req, res) => {
    handle(req, res).catch(err => {
      const status = Number(err.status || 500);
      if (status >= 500) console.error(`[error] ${req.method} ${req.url}:`, err);
      if (res.headersSent) { try { res.end(); } catch {} return; }
      if (req.url && req.url.startsWith('/api/download/') && req.method === 'GET') {
        return downloadErrorPage(res, status, err.status ? err.message : 'This download link is invalid, expired or has reached its limit.');
      }
      if (req.url && req.url.startsWith('/api/')) {
        return sendJson(res, status, { ok: false, error: err.status ? err.message : 'Something went wrong. Please try again.' });
      }
      sendText(res, status, err.status ? err.message : 'Something went wrong.');
    });
  });
  server.listen(config.port, '0.0.0.0', () => {
    console.log(`\n  Luxonixstacks website is running\n  → ${config.siteUrl}\n  → Portal: ${config.siteUrl}/portal\n  → Database: ${db.client}${db.client === 'sqlite' ? ` (${config.db.sqliteFile})` : ''}\n  → Storage: ${config.storage.driver}\n  → Email: ${config.smtp.pass ? 'SMTP configured' : 'outbox mode (SMTP_PASS not set)'}\n`);
  });
  const shutdown = async () => { server.close(); await db.close().catch(() => {}); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

let handlerReady = null;
async function handler(req, res) {
  try {
    if (!handlerReady) {
      handlerReady = init().catch(err => { handlerReady = null; throw err; });
    }
    await handlerReady;
    await handle(req, res);
  } catch (err) {
    const status = Number(err.status || 500);
    if (status >= 500) console.error(`[handler] ${req.method} ${req.url}:`, err);
    if (res.headersSent) { try { res.end(); } catch {} return; }
    if (req.url && req.url.startsWith('/api/download/') && req.method === 'GET') {
      return downloadErrorPage(res, status, err.status ? err.message : 'This download link is invalid, expired or has reached its limit.');
    }
    if (req.url && req.url.startsWith('/api/')) {
      return sendJson(res, status, { ok: false, error: err.status ? err.message : 'Something went wrong. Please try again.' });
    }
    sendText(res, status, err.status ? err.message : 'Something went wrong.');
  }
}

if (require.main === module) start().catch(err => { console.error('Failed to start:', err); process.exit(1); });
module.exports = handler;
module.exports.handle = handle;
module.exports.start = start;
module.exports.init = init;
module.exports.handler = handler;
