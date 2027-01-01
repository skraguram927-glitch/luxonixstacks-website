-- Additive SQLite migration: internship certificate release gating and one-time email tracking.
-- The Node backend applies this automatically on startup; this file is provided for manual SQLite maintenance.

ALTER TABLE internship_certificates ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE internship_certificates ADD COLUMN approved_at TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN approved_by INTEGER;
ALTER TABLE internship_certificates ADD COLUMN approved_by_name TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_emailed_at TEXT DEFAULT '';
