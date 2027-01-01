-- Additive migration: internship certificate reference numbers, PDF metadata and download tokens.
-- Safe for existing production data. The Node backend also applies this migration automatically on startup.

ALTER TABLE internship_certificates ADD COLUMN reference_number VARCHAR(80) NULL;
ALTER TABLE internship_certificates ADD COLUMN certificate_file_key VARCHAR(500) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_file_name VARCHAR(255) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_file_mime VARCHAR(120) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN certificate_file_size INT NOT NULL DEFAULT 0;
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_key VARCHAR(500) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_name VARCHAR(255) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_mime VARCHAR(120) DEFAULT '';
ALTER TABLE internship_certificates ADD COLUMN offer_letter_file_size INT NOT NULL DEFAULT 0;

-- Backfill existing certificates in id order starting at LSISR2026001.
SET @lxs_ref_seq := 0;
UPDATE internship_certificates
SET reference_number = CONCAT('LSISR2026', LPAD(@lxs_ref_seq := @lxs_ref_seq + 1, 3, '0'))
WHERE reference_number IS NULL OR reference_number = ''
ORDER BY id ASC;

ALTER TABLE internship_certificates ADD UNIQUE KEY uq_internship_reference (reference_number);

CREATE TABLE IF NOT EXISTS internship_download_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  certificate_id INT NOT NULL,
  kind VARCHAR(30) NOT NULL,
  token_hash VARCHAR(128) NOT NULL UNIQUE,
  expires_at VARCHAR(40) NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_internship_tokens_cert (certificate_id),
  INDEX idx_internship_tokens_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
