'use strict';
const db = require('./db');
const { DEFAULT_CONTENT } = require('./defaults');
const { nowIso } = require('./utils');

function isPlainObject(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function merge(base, extra) {
  if (Array.isArray(extra)) return extra;
  if (isPlainObject(base) && isPlainObject(extra)) {
    const out = {};
    for (const key of Object.keys(base)) out[key] = key in extra ? merge(base[key], extra[key]) : base[key];
    for (const key of Object.keys(extra)) if (!(key in out)) out[key] = extra[key];
    return out;
  }
  return extra === undefined ? base : extra;
}
async function getContent() {
  const rows = await db.all('SELECT setting_key, setting_value FROM settings');
  const stored = {};
  for (const row of rows) {
    try { stored[row.setting_key] = JSON.parse(row.setting_value); } catch { /* ignore corrupt value */ }
  }
  return merge(DEFAULT_CONTENT, stored);
}
async function setContentKey(key, value) {
  const now = nowIso();
  const json = JSON.stringify(value);
  const existing = await db.get('SELECT setting_key FROM settings WHERE setting_key = ?', [key]);
  if (existing) await db.run('UPDATE settings SET setting_value = ?, updated_at = ? WHERE setting_key = ?', [json, now, key]);
  else await db.run('INSERT INTO settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)', [key, json, now]);
}
async function getSetting(key, fallback = null) {
  const row = await db.get('SELECT setting_value FROM settings WHERE setting_key = ?', [key]);
  if (!row) return fallback;
  try { return JSON.parse(row.setting_value); } catch { return fallback; }
}
module.exports = { getContent, setContentKey, getSetting, merge };
