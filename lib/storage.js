'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('./config');

function safeKey(key) {
  const clean = String(key || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!clean || clean.split('/').some(part => part === '..' || part === '')) throw new Error('Invalid storage key');
  return clean;
}
function localPath(key) {
  const full = path.resolve(config.storage.dir, safeKey(key));
  const root = path.resolve(config.storage.dir);
  if (!full.startsWith(root + path.sep)) throw new Error('Invalid storage key');
  return full;
}
function hmac(key, data, encoding) { return crypto.createHmac('sha256', key).update(data).digest(encoding); }
function sha256Hex(data) { return crypto.createHash('sha256').update(data).digest('hex'); }
function encodeKey(key) { return safeKey(key).split('/').map(encodeURIComponent).join('/'); }

function s3Url(key) {
  const endpoint = new URL(config.storage.endpoint);
  const basePath = endpoint.pathname.replace(/\/$/, '');
  const bucket = config.storage.bucket;
  const encoded = encodeKey(key);
  const usePath = config.storage.forcePathStyle || /\.r2\.cloudflarestorage\.com$/i.test(endpoint.hostname) || endpoint.hostname === 'localhost' || /^127\./.test(endpoint.hostname);
  if (usePath) {
    endpoint.pathname = `${basePath}/${encodeURIComponent(bucket)}/${encoded}`;
  } else {
    endpoint.hostname = `${bucket}.${endpoint.hostname}`;
    endpoint.pathname = `${basePath}/${encoded}`;
  }
  return endpoint;
}

function s3Headers(method, url, body, contentType) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body || Buffer.alloc(0));
  const headers = {
    host: url.host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate
  };
  if (contentType) headers['content-type'] = contentType;
  const sorted = Object.keys(headers).sort();
  const canonicalHeaders = sorted.map(h => `${h}:${String(headers[h]).trim()}\n`).join('');
  const signedHeaders = sorted.join(';');
  const canonicalRequest = [method, url.pathname, url.searchParams.toString(), canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const scope = `${dateStamp}/${config.storage.region}/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
  const kDate = hmac('AWS4' + config.storage.secretAccessKey, dateStamp);
  const kRegion = hmac(kDate, config.storage.region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = hmac(kSigning, stringToSign, 'hex');
  headers.authorization = `AWS4-HMAC-SHA256 Credential=${config.storage.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  return headers;
}

async function s3Request(method, key, body, contentType) {
  if (!config.storage.endpoint || !config.storage.bucket || !config.storage.accessKeyId || !config.storage.secretAccessKey) {
    throw new Error('S3 storage is selected but S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID or S3_SECRET_ACCESS_KEY is missing.');
  }
  const url = s3Url(key);
  const headers = s3Headers(method, url, body, contentType);
  const res = await fetch(url, { method, headers, body: body || undefined });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Cloud storage ${method} failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return res;
}

async function put(key, buffer, contentType = 'application/octet-stream') {
  const k = safeKey(key);
  if (config.storage.driver === 's3') {
    await s3Request('PUT', k, buffer, contentType);
    return k;
  }
  const file = localPath(k);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buffer);
  return k;
}

async function get(key) {
  const k = safeKey(key);
  if (config.storage.driver === 's3') {
    const res = await s3Request('GET', k);
    return Buffer.from(await res.arrayBuffer());
  }
  return fs.readFileSync(localPath(k));
}

async function remove(key) {
  const k = safeKey(key);
  if (config.storage.driver === 's3') {
    await s3Request('DELETE', k);
    return;
  }
  try { fs.unlinkSync(localPath(k)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
}

async function exists(key) {
  try { await get(key); return true; } catch { return false; }
}

function mimeFor(name = '') {
  const ext = path.extname(String(name)).toLowerCase();
  return ({
    '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.gif': 'image/gif', '.svg': 'image/svg+xml', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.zip': 'application/zip', '.json': 'application/json'
  })[ext] || 'application/octet-stream';
}
function safeFileName(name = 'file') {
  const base = path.basename(String(name)).replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_').slice(-120);
  return base || 'file';
}
module.exports = { put, get, remove, exists, mimeFor, safeFileName, safeKey };
