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
      "ALTER TABLE internship_otps ADD COLUMN email VARCHAR(190) NOT NULL DEFAULT ''"
    ]) { try { await mysqlPool.query(alter); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
  } else {
    const { DatabaseSync } = require('node:sqlite');
    sqliteDb = new DatabaseSync(config.db.sqliteFile);
    sqliteDb.exec('PRAGMA journal_mode = DELETE; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    for (const sql of SQLITE) sqliteDb.exec(sql);
    for (const col of ['department', 'phone']) { try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN ${col} TEXT DEFAULT ''`); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
    for (const table of ['internship_certificates', 'internship_otps']) { try { sqliteDb.exec(`ALTER TABLE ${table} ADD COLUMN email TEXT NOT NULL DEFAULT ''`); } catch (e) { if (!/duplicate column/i.test(String(e.message || ''))) throw e; } }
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
