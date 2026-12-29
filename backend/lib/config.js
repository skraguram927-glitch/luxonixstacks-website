'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');

// Minimal .env loader (no external dependency). Existing environment variables win.
(function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
})();
function resolveFromRoot(p) { return path.isAbsolute(p) ? p : path.join(ROOT, p); }
const IS_VERCEL = Boolean(process.env.VERCEL);

const config = {
  root: ROOT,
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  siteUrl: (process.env.SITE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, ''),
  canonicalHost: (process.env.CANONICAL_HOST || '').trim().toLowerCase(),
  db: {
    client: (process.env.DB_CLIENT || 'sqlite').toLowerCase(),
    sqliteFile: resolveFromRoot(process.env.SQLITE_FILE || (IS_VERCEL ? '/tmp/luxonix.sqlite' : './data/luxonix.sqlite')),
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'luxonix',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'luxonixstacks'
  },
  storage: {
    driver: (process.env.STORAGE_DRIVER || 'local').toLowerCase(),
    dir: resolveFromRoot(process.env.STORAGE_DIR || (IS_VERCEL ? '/tmp/storage' : './storage')),
    endpoint: (process.env.S3_ENDPOINT || '').replace(/\/$/, ''),
    region: process.env.S3_REGION || 'auto',
    bucket: process.env.S3_BUCKET || '',
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
    forcePathStyle: String(process.env.S3_FORCE_PATH_STYLE || 'false') === 'true'
  },
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    user: process.env.SMTP_USER || 'luxonixstacks@gmail.com',
    pass: (function () { var v = process.env.SMTP_PASS_NEW || process.env.SMTP_PASS || ((process.env.SMTP_PASS_A && process.env.SMTP_PASS_B) ? (process.env.SMTP_PASS_A + process.env.SMTP_PASS_B) : ''); return String(v).replace(/[^A-Za-z0-9]/g, ''); })()
  },
  mailFrom: process.env.MAIL_FROM || 'Luxonixstacks Website <luxonixstacks@gmail.com>',
  mailTo: process.env.MAIL_TO || 'luxonixstacks@gmail.com',
  google: {
    mapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
    placeId: process.env.GOOGLE_PLACE_ID || ''
  },
  sessionHours: Number(process.env.SESSION_HOURS || 12),
  isProd: (process.env.NODE_ENV || 'development') === 'production'
};

fs.mkdirSync(config.storage.dir, { recursive: true });
fs.mkdirSync(path.dirname(config.db.sqliteFile), { recursive: true });
module.exports = config;
