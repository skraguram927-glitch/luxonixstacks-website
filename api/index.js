'use strict';

let app = null;
let loadError = null;

try {
  app = require('../server');
} catch (err) {
  loadError = err;
  console.error('[vercel] startup require failed:', err);
}

module.exports = async function handler(req, res) {
  if (loadError) {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({
        ok: false,
        error: 'Server startup failed',
        detail: String(loadError && (loadError.stack || loadError.message) || loadError)
      }));
    }
    return;
  }
  try {
    return await app(req, res);
  } catch (err) {
    console.error('[vercel] handler failed:', err);
    if (res.headersSent) { try { res.end(); } catch {} return; }
    res.statusCode = Number(err.status || 500);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({
      ok: false,
      error: 'Handler failed',
      detail: String(err && (err.stack || err.message) || err)
    }));
  }
};
