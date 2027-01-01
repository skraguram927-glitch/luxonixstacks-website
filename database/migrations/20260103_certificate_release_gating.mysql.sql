-- Additive migration: internship certificate release gating (MD approval / 24h post-completion)
-- and one-time certificate email tracking. Safe for existing production data.
-- The Node backend also applies these changes automatically on startup.

ALTER TABLE internship_certificates ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'pending';
ALTER TABLE internship_certificates ADD COLUMN approved_at VARCHAR(40) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN approved_by INT;
ALTER TABLE internship_certificates ADD COLUMN approved_by_name VARCHAR(160) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_emailed_at VARCHAR(40) DEFAULT '';
