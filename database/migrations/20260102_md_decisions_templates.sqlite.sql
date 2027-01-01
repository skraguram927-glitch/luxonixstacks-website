-- Additive SQLite migration: MD decision/reply tracking and uploadable document templates.
-- The Node backend applies this automatically on startup; this file is provided for manual SQLite maintenance.

ALTER TABLE leads ADD COLUMN decision TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN decision_at TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN decided_by INTEGER;
ALTER TABLE leads ADD COLUMN decided_by_name TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN reply_sent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN reply_error TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN reply_message TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN reply_sent_at TEXT DEFAULT '';

ALTER TABLE applications ADD COLUMN decision TEXT DEFAULT '';
ALTER TABLE applications ADD COLUMN decision_at TEXT DEFAULT '';
ALTER TABLE applications ADD COLUMN decided_by INTEGER;
ALTER TABLE applications ADD COLUMN decided_by_name TEXT DEFAULT '';
ALTER TABLE applications ADD COLUMN reply_sent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE applications ADD COLUMN reply_error TEXT DEFAULT '';
ALTER TABLE applications ADD COLUMN reply_message TEXT DEFAULT '';
ALTER TABLE applications ADD COLUMN reply_sent_at TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS document_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_key TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL,
  file_name TEXT DEFAULT '',
  file_mime TEXT DEFAULT '',
  file_size INTEGER NOT NULL DEFAULT 0,
  uploaded_by INTEGER,
  uploaded_by_name TEXT DEFAULT '',
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
