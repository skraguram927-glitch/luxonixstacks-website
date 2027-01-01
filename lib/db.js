'use strict';
const fs = require('fs');
const config = require('./config');
const { SQLITE, MYSQL } = require('./schema');

let client = config.db.client;
let sqliteDb = null;
let mysqlPool = null;

function normalizeParams(params) {
  return (params || []).map(v => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
}

async function init() {
  if (client === 'mysql') {
    let mysql;
    try { mysql = require('mysql2/promise'); }
    catch (e) { throw new Error('DB_CLIENT=mysql requires the "mysql2" package. Run: npm install'); }
    mysqlPool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      waitForConnections: true,
      connectionLimit: 10,
      dateStrings: true,
      charset: 'utf8mb4'
    });
    for (const sql of MYSQL) await mysqlPool.query(sql);
    for (const alter of [
      "ALTER TABLE users ADD COLUMN department VARCHAR(160) DEFAULT ''",
      "ALTER TABLE users ADD COLUMN phone VARCHAR(60) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN email VARCHAR(190) NOT NULL DEFAULT ''",
      "ALTER TABLE internship_otps ADD COLUMN email VARCHAR(190) NOT NULL DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN reference_number VARCHAR(80) NULL",
      "ALTER TABLE internship_certificates ADD COLUMN certificate_file_key VARCHAR(500) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN certificate_file_name VARCHAR(255) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN certificate_file_mime VARCHAR(120) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN certificate_file_size INT NOT NULL DEFAULT 0",
      "ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_key VARCHAR(500) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_name VARCHAR(255) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_mime VARCHAR(120) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_size INT NOT NULL DEFAULT 0",
      "ALTER TABLE internship_certificates ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'pending'",
      "ALTER TABLE internship_certificates ADD COLUMN approved_at VARCHAR(40) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN approved_by INT",
      "ALTER TABLE internship_certificates ADD COLUMN approved_by_name VARCHAR(160) DEFAULT ''",
      "ALTER TABLE internship_certificates ADD COLUMN certificate_emailed_at VARCHAR(40) DEFAULT ''",
      "ALTER TABLE leads ADD COLUMN decision VARCHAR(30) DEFAULT ''",
      "ALTER TABLE leads ADD COLUMN decision_at VARCHAR(40) DEFAULT ''",
      "ALTER TABLE leads ADD COLUMN decided_by INT",
      "ALTER TABLE leads ADD COLUMN decided_by_name VARCHAR(160) DEFAULT ''",
      "ALTER TABLE leads ADD COLUMN reply_sent TINYINT NOT NULL DEFAULT 0",
      "ALTER TABLE leads ADD COLUMN reply_error TEXT",
      "ALTER TABLE leads ADD COLUMN reply_message LONGTEXT",
      "ALTER TABLE leads ADD COLUMN reply_sent_at VARCHAR(40) DEFAULT ''",
      "ALTER TABLE applications ADD COLUMN decision VARCHAR(30) DEFAULT ''",
      "ALTER TABLE applications ADD COLUMN decision_at VARCHAR(40) DEFAULT ''",
      "ALTER TABLE applications ADD COLUMN decided_by INT",
      "ALTER TABLE applications ADD COLUMN decided_by_name VARCHAR(160) DEFAULT ''",
      "ALTER TABLE applications ADD COLUMN reply_sent TINYINT NOT NULL DEFAULT 0",
      "ALTER TABLE applications ADD COLUMN reply_error TEXT",
      "ALTER TABLE applications ADD COLUMN reply_message LONGTEXT",
      "ALTER TABLE applications ADD COLUMN reply_sent_at VARCHAR(40) DEFAULT ''"
    ]) { try { await mysqlPool.query(alter); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
    await backfillReferenceNumbers({
      all: async (sql, params) => { const [rows] = await mysqlPool.query(sql, params); return rows; },
      run: async (sql, params) => { await mysqlPool.query(sql, params); }
    });
    try { await mysqlPool.query('ALTER TABLE internship_certificates ADD UNIQUE KEY uq_internship_reference (reference_number)'); }
    catch (e) { if (!/duplicate key name|duplicate column|already exists/i.test(String(e.message || ''))) throw e; }
  } else {
    const { DatabaseSync } = require('node:sqlite');
    sqliteDb = new DatabaseSync(config.db.sqliteFile);
    sqliteDb.exec('PRAGMA journal_mode = DELETE; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    for (const sql of SQLITE) sqliteDb.exec(sql);
    for (const col of ['department', 'phone']) { try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN ${col} TEXT DEFAULT ''`); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
    for (const table of ['internship_certificates', 'internship_otps']) { try { sqliteDb.exec(`ALTER TABLE ${table} ADD COLUMN email TEXT NOT NULL DEFAULT ''`); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
    const sqliteColumns = [
      'reference_number TEXT',
      "certificate_file_key TEXT DEFAULT ''",
      "certificate_file_name TEXT DEFAULT ''",
      "certificate_file_mime TEXT DEFAULT ''",
      'certificate_file_size INTEGER NOT NULL DEFAULT 0',
      "offer_letter_file_key TEXT DEFAULT ''",
      "offer_letter_file_name TEXT DEFAULT ''",
      "offer_letter_file_mime TEXT DEFAULT ''",
      'offer_letter_file_size INTEGER NOT NULL DEFAULT 0',
      "approval_status TEXT NOT NULL DEFAULT 'pending'",
      "approved_at TEXT DEFAULT ''",
      'approved_by INTEGER',
      "approved_by_name TEXT DEFAULT ''",
      "certificate_emailed_at TEXT DEFAULT ''"
    ];
    for (const col of sqliteColumns) { try { sqliteDb.exec(`ALTER TABLE internship_certificates ADD COLUMN ${col}`); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
    const decisionColumns = [
      "decision TEXT DEFAULT ''",
      "decision_at TEXT DEFAULT ''",
      'decided_by INTEGER',
      "decided_by_name TEXT DEFAULT ''",
      'reply_sent INTEGER NOT NULL DEFAULT 0',
      "reply_error TEXT DEFAULT ''",
      "reply_message TEXT DEFAULT ''",
      "reply_sent_at TEXT DEFAULT ''"
    ];
    for (const table of ['leads', 'applications']) {
      for (const col of decisionColumns) { try { sqliteDb.exec(`ALTER TABLE ${table} ADD COLUMN ${col}`); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
    }
    await backfillReferenceNumbers({
      all: async (sql, params) => sqliteDb.prepare(sql).all(...(params || [])),
      run: async (sql, params) => { sqliteDb.prepare(sql).run(...(params || [])); }
    });
    sqliteDb.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_internship_ref_number ON internship_certificates(reference_number)');
  }
}

async function backfillReferenceNumbers(conn) {
  const rows = await conn.all('SELECT id, reference_number, created_at FROM internship_certificates ORDER BY id ASC');
  let max = 0;
  for (const row of rows) {
    const m = /^LSISR2026(\d+)$/i.exec(String(row.reference_number || '').trim());
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  for (const row of rows) {
    if (row.reference_number && String(row.reference_number).trim() !== '') continue;
    max += 1;
    const ref = 'LSISR2026' + String(max).padStart(3, '0');
    await conn.run('UPDATE internship_certificates SET reference_number = ? WHERE id = ?', [ref, row.id]);
  }
}

async function all(sql, params = []) {
  const p = normalizeParams(params);
  if (client === 'mysql') {
    const [rows] = await mysqlPool.query(sql, p);
    return rows;
  }
  return sqliteDb.prepare(sql).all(...p);
}

async function get(sql, params = []) {
  const rows = await all(sql, params);
  return rows[0] || null;
}

async function run(sql, params = []) {
  const p = normalizeParams(params);
  if (client === 'mysql') {
    const [result] = await mysqlPool.query(sql, p);
    return { changes: result.affectedRows || 0, lastInsertRowid: result.insertId || 0 };
  }
  const result = sqliteDb.prepare(sql).run(...p);
  return { changes: Number(result.changes || 0), lastInsertRowid: Number(result.lastInsertRowid || 0) };
}

async function exec(sql) {
  if (client === 'mysql') { await mysqlPool.query(sql); return; }
  sqliteDb.exec(sql);
}

async function close() {
  if (mysqlPool) await mysqlPool.end();
  if (sqliteDb) sqliteDb.close();
}

module.exports = { init, all, get, run, exec, close, get client() { return client; } };
