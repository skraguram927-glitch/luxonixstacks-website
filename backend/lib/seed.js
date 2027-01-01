'use strict';
const fs = require('fs');
const path = require('path');
const db = require('./db');
const config = require('./config');
const storage = require('./storage');
const { DEFAULT_CONTENT, CERTIFICATES, INTERNSHIP_CERTIFICATES, TEAM, JOBS } = require('./defaults');
const { hashPassword, nowIso } = require('./utils');
const internship = require('./internship');

async function seedDatabase() {
  const now = nowIso();

  const userCount = await db.get('SELECT COUNT(*) AS c FROM users');
  if (!Number(userCount.c)) {
    for (const member of TEAM) {
      await db.run(
        'INSERT INTO users (username, name, title, bio, photo_key, email, password_hash, role, display_order, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [member.username, member.name, member.title, member.bio, '', '', hashPassword(member.password), 'managing_director', member.display_order, 1, now, now]
      );
    }
    console.log('[seed] Created 3 managing director accounts.');
  }

  for (const [key, value] of Object.entries(DEFAULT_CONTENT)) {
    const existing = await db.get('SELECT setting_key FROM settings WHERE setting_key = ?', [key]);
    if (!existing) await db.run('INSERT INTO settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)', [key, JSON.stringify(value), now]);
  }

  // One-time content migration: remove the old locality from saved address and map links.
  const addressReplacements = [
    ['Vengampatti, Mallur, Salem, Tamil Nadu 636203', 'Mallur, Salem, Tamil Nadu 636203'],
    ['Vengampatti%2C%20Mallur%2C%20Salem%2C%20Tamil%20Nadu%20636203', 'Mallur%2C%20Salem%2C%20Tamil%20Nadu%20636203'],
    ['Luxonixstacks+LLP+Vengampatti+Mallur+Salem+Tamil+Nadu+636203', 'Luxonixstacks+LLP+Mallur+Salem+Tamil+Nadu+636203']
  ];
  const savedSettings = await db.all('SELECT setting_key, setting_value FROM settings');
  for (const row of savedSettings) {
    let value = String(row.setting_value || '');
    const before = value;
    for (const [from, to] of addressReplacements) value = value.split(from).join(to);
    if (value !== before) await db.run('UPDATE settings SET setting_value = ?, updated_at = ? WHERE setting_key = ?', [value, now, row.setting_key]);
  }

  const certCount = await db.get('SELECT COUNT(*) AS c FROM certificates');
  if (!Number(certCount.c)) {
    for (const cert of CERTIFICATES) {
      await db.run(
        'INSERT INTO certificates (verification_code, title, authority, standard, certificate_no, holder, status, issued_on, valid_until, description, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [cert.verification_code, cert.title, cert.authority, cert.standard, cert.certificate_no, cert.holder, cert.status, cert.issued_on, cert.valid_until, cert.description, cert.sort_order, now, now]
      );
    }
    console.log('[seed] Created 4 certification records.');
  }

  const internshipCount = await db.get('SELECT COUNT(*) AS c FROM internship_certificates');
  if (!Number(internshipCount.c)) {
    for (const cert of INTERNSHIP_CERTIFICATES) {
      const ref = await internship.nextReferenceNumber();
      await db.run(
        'INSERT INTO internship_certificates (certificate_number, reference_number, candidate_name, mobile, email, program, start_date, end_date, issued_on, status, notes, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [cert.certificate_number, ref, cert.candidate_name, cert.mobile, cert.email || '', cert.program, cert.start_date, cert.end_date, cert.issued_on, cert.status, cert.notes, null, now, now]
      );
    }
    console.log('[seed] Created sample internship certificate records.');
  }

  const jobCount = await db.get('SELECT COUNT(*) AS c FROM jobs');
  if (!Number(jobCount.c)) {
    for (const job of JOBS) {
      await db.run(
        'INSERT INTO jobs (title, type, department, location, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [job.title, job.type, job.department, job.location, job.description, job.status, now, now]
      );
    }
  }

  const productCount = await db.get('SELECT COUNT(*) AS c FROM products');
  if (!Number(productCount.c)) {
    let order = 0;
    for (const p of DEFAULT_CONTENT.products || []) {
      await db.run(
        'INSERT INTO products (type, name, description, price_label, price_amount, features, availability, status, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['software', p.name, (p.tagline ? p.tagline + ' — ' : '') + (p.description || ''), p.price_label || '', Number(p.price_amount || 0), (p.features || []).join(', '), 'Available', 'active', order++, now, now]
      );
    }
    for (const h of DEFAULT_CONTENT.hardware || []) {
      await db.run(
        'INSERT INTO products (type, name, description, price_label, price_amount, features, availability, status, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['hardware', h.name, h.description || '', h.price_label || '', Number(h.price_amount || 0), '', h.availability || 'Available on order', 'active', order++, now, now]
      );
    }
    console.log('[seed] Created software and hardware product records.');
  }

  const projectCount = await db.get('SELECT COUNT(*) AS c FROM projects');
  if (!Number(projectCount.c)) {
    const projects = [
      { title: 'Luxonix CRM rollout for a growing sales team', description: 'Lead pipeline, follow-up reminders and conversion reporting tailored to the client workflow.', location: 'Salem, Tamil Nadu' },
      { title: 'Billing and stock system for a retail business', description: 'GST-ready invoicing, stock tracking and daily sales reports with role-based staff access.', location: 'Tamil Nadu' }
    ];
    let order = 0;
    for (const p of projects) {
      await db.run('INSERT INTO projects (title, description, location, image_key, status, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [p.title, p.description, p.location, '', 'active', order++, now, now]);
    }
    console.log('[seed] Created sample project records.');
  }

  const docCount = await db.get('SELECT COUNT(*) AS c FROM documents');
  if (!Number(docCount.c)) {
    const seedFile = path.join(config.root, 'seed-assets', 'Luxonixstacks-Company-Profile.pdf');
    if (fs.existsSync(seedFile)) {
      const buffer = fs.readFileSync(seedFile);
      const key = 'documents/luxonixstacks-company-profile.pdf';
      await storage.put(key, buffer, 'application/pdf');
      await db.run(
        'INSERT INTO documents (title, description, category, file_key, file_name, mime_type, size_bytes, visibility, uploaded_by, download_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['Luxonixstacks Company Profile', 'Company overview, service lines, certifications and contact details. External downloads require managing director approval.', 'Company Profile', key, 'Luxonixstacks-Company-Profile.pdf', 'application/pdf', buffer.length, 'requestable', null, 0, now, now]
      );
      console.log('[seed] Added company profile document to the approval-based document room.');
    }
  }
}

module.exports = { seedDatabase };
