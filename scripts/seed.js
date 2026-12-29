'use strict';
const db = require('../lib/db');
const { seedDatabase } = require('../lib/seed');
(async () => {
  await db.init();
  await seedDatabase();
  console.log('Seed complete.');
  await db.close();
})().catch(err => { console.error(err); process.exit(1); });
