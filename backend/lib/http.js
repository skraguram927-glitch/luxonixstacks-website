'use strict';

function httpError(status, message, extra) {
  const err = new Error(message);
  err.status = status;
  if (extra) Object.assign(err, extra);
  return err;
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    req.on('data', chunk => {
      if (done) return;
      size += chunk.length;
      if (size > maxBytes) {
        done = true;
        reject(httpError(413, 'Request is too large.'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => { if (!done) resolve(Buffer.concat(chunks)); });
    req.on('error', err => { if (!done) reject(err); });
  });
}

async function readJson(req, maxBytes = 1024 * 1024) {
  const buf = await readBody(req, maxBytes);
  if (!buf.length) return {};
  try {
    const data = JSON.parse(buf.toString('utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not object');
    return data;
  } catch { throw httpError(400, 'Invalid JSON request body.'); }
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  if (!match) throw httpError(400, 'Invalid multipart request.');
  const boundary = match[1] || match[2];
  const delimiter = Buffer.from(`--${boundary}`);
  const fields = {};
  const files = [];
  let pos = buffer.indexOf(delimiter);
  if (pos === -1) throw httpError(400, 'Invalid multipart request.');
  while (pos !== -1) {
    const start = pos + delimiter.length;
    if (buffer.slice(start, start + 2).toString() === '--') break;
    const next = buffer.indexOf(delimiter, start);
    if (next === -1) break;
    let part = buffer.slice(start, next);
    if (part.slice(0, 2).toString() === '\r\n') part = part.slice(2);
    if (part.slice(-2).toString() === '\r\n') part = part.slice(0, -2);
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const headerText = part.slice(0, headerEnd).toString('latin1');
      const content = part.slice(headerEnd + 4);
      const disp = /content-disposition:\s*form-data;\s*([^\r\n]+)/i.exec(headerText);
      if (disp) {
        const nameMatch = /name="([^"]*)"/i.exec(disp[1]);
        const filenameMatch = /filename="([^"]*)"/i.exec(disp[1]);
        const typeMatch = /content-type:\s*([^\r\n;]+)/i.exec(headerText);
        const field = nameMatch ? nameMatch[1] : '';
        if (filenameMatch) {
          files.push({
            field,
            filename: filenameMatch[1] || 'file',
            contentType: (typeMatch ? typeMatch[1].trim() : 'application/octet-stream').toLowerCase(),
            buffer: content
          });
        } else if (field) {
          fields[field] = content.toString('utf8');
        }
      }
    }
    pos = next;
  }
  return { fields, files };
}

async function readMultipart(req, maxBytes = 10 * 1024 * 1024) {
  const contentType = req.headers['content-type'] || '';
  if (!/^multipart\/form-data/i.test(contentType)) throw httpError(400, 'Expected a multipart form upload.');
  const buf = await readBody(req, maxBytes);
  return parseMultipart(buf, contentType);
}

function sendJson(res, status, data, headers) {
  const body = JSON.stringify(data);
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  }, headers || {}));
  res.end(body);
}

function sendText(res, status, text, contentType = 'text/plain; charset=utf-8', headers) {
  res.writeHead(status, Object.assign({
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(text)
  }, headers || {}));
  res.end(text);
}

function redirect(res, location, status = 302) {
  res.writeHead(status, { Location: location });
  res.end();
}

module.exports = { httpError, readBody, readJson, readMultipart, sendJson, sendText, redirect };
