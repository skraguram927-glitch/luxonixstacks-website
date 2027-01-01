-- Additive SQLite migration: internship certificate reference numbers, PDF metadata and download tokens.
-- The Node backend applies this automatically on startup; this file is provided for manual SQLite maintenance.

ALTER TABLE internship_certificates ADD COLUMN reference_number TEXT;
ALTER TABLE internship_certificates ADD COLUMN certificate_file_key TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_file_name TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_file_mime TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_file_size INTEGER NOT NULL DEFAULT 0;
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_key TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_name TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_mime TEXT DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_size INTEGER NOT NULL DEFAULT 0;

-- Backfill existing rows in id order using a correlated count of earlier rows.
UPDATE internship_certificates
SET reference_number = (
  SELECT 'LSISR2026' || substr('000' || (COUNT(*) + 1), -3)
  FROM internship_certificates AS earlier
  WHERE earlier.id <= internship_certificates.id
)
WHERE reference_number IS NULL OR reference_number = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_internship_ref_number ON internship_certificates(reference_number);

CREATE TABLE IF NOT EXISTS internship_download_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  certificate_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_internship_tokens_cert ON internship_download_tokens(certificate_id);
