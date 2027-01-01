-- Additive migration: MD decision/reply tracking for enquiries & applications and uploadable document templates.
-- Safe for existing production data. The Node backend also applies these changes automatically on startup.

ALTER TABLE leads ADD COLUMN decision VARCHAR(30) DEFAULT '';
ALTER TABLE leads ADD COLUMN decision_at VARCHAR(40) DEFAULT '';
ALTER TABLE leads ADD COLUMN decided_by INT;
ALTER TABLE leads ADD COLUMN decided_by_name VARCHAR(160) DEFAULT '';
ALTER TABLE leads ADD COLUMN reply_sent TINYINT NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN reply_error TEXT;
ALTER TABLE leads ADD COLUMN reply_message LONGTEXT;
ALTER TABLE leads ADD COLUMN reply_sent_at VARCHAR(40) DEFAULT '';

ALTER TABLE applications ADD COLUMN decision VARCHAR(30) DEFAULT '';
ALTER TABLE applications ADD COLUMN decision_at VARCHAR(40) DEFAULT '';
ALTER TABLE applications ADD COLUMN decided_by INT;
ALTER TABLE applications ADD COLUMN decided_by_name VARCHAR(160) DEFAULT '';
ALTER TABLE applications ADD COLUMN reply_sent TINYINT NOT NULL DEFAULT 0;
ALTER TABLE applications ADD COLUMN reply_error TEXT;
ALTER TABLE applications ADD COLUMN reply_message LONGTEXT;
ALTER TABLE applications ADD COLUMN reply_sent_at VARCHAR(40) DEFAULT '';

CREATE TABLE IF NOT EXISTS document_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_key VARCHAR(60) NOT NULL UNIQUE,
  content LONGTEXT NOT NULL,
  file_name VARCHAR(255) DEFAULT '',
  file_mime VARCHAR(120) DEFAULT '',
  file_size INT NOT NULL DEFAULT 0,
  uploaded_by INT,
  uploaded_by_name VARCHAR(160) DEFAULT '',
  updated_at VARCHAR(40) NOT NULL,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
