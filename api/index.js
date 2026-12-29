'use strict';
const { handle, init } = require('../server');

let ready = null;

module.exports = async function handler(req, res) {
  try {
    if (!ready) {
      ready = init().catch(err => { ready = null; throw err; });
    }
    await ready;
    await handle(req, res);
  } catch (err) {
    const status = Number(err.status || 500);
    console.error(`[vercel] ${req.method} ${req.url}:`, err);
    if (res.headersSent) { try { res.end(); } catch {} return; }
    res.statusCode = status;
    if (req.url && req.url.startsWith('/api/')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: err.status ? err.message : 'Something went wrong. Please try again.' }));
    } else {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(err.status ? err.message : 'Something went wrong.');
    }
  }
};
