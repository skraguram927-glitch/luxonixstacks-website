'use strict';
const fs = require('fs');
const path = require('path');

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is required.`);
  return v;
}

(async () => {
  let mysql;
  try {
    mysql = require('mysql2/promise');
  } catch (err) {
    console.error('mysql2 is not installed. Run "npm install" in the project root first.');
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host: required('DB_HOST'),
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER'),
    password: required('DB_PASSWORD'),
    database: required('DB_NAME'),
    multipleStatements: true,
    connectTimeout: 20000
  });

  try {
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(sql);
    console.log('Luxonixstacks database schema loaded successfully.');
  } finally {
    await connection.end();
  }
})().catch(err => {
  console.error('Schema load failed:', err.message);
  process.exit(1);
});
