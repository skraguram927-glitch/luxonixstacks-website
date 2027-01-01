-- Luxonixstacks MySQL schema
-- Run this on your separate MySQL database before starting the backend.

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  title VARCHAR(160) DEFAULT '',
  bio TEXT,
  photo_key VARCHAR(255) DEFAULT '',
  email VARCHAR(190) DEFAULT '',
  department VARCHAR(160) DEFAULT '',
  phone VARCHAR(60) DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'managing_director',
  display_order INT NOT NULL DEFAULT 0,
  active TINYINT NOT NULL DEFAULT 1,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token_hash VARCHAR(128) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  expires_at VARCHAR(40) NOT NULL,
  ip VARCHAR(80) DEFAULT '',
  user_agent VARCHAR(500) DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_sessions_user (user_id),
  INDEX idx_sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS visitors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  visitor_id VARCHAR(80) NOT NULL,
  ip VARCHAR(80) DEFAULT '',
  user_agent VARCHAR(500) DEFAULT '',
  path VARCHAR(500) DEFAULT '',
  referrer VARCHAR(700) DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_visitors_created (created_at),
  INDEX idx_visitors_visitor (visitor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(60) DEFAULT '',
  company VARCHAR(190) DEFAULT '',
  service VARCHAR(160) DEFAULT '',
  budget VARCHAR(80) DEFAULT '',
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'new',
  notes TEXT,
  source VARCHAR(80) DEFAULT 'website',
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_leads_created (created_at),
  INDEX idx_leads_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(40) NOT NULL UNIQUE,
  type VARCHAR(20) NOT NULL DEFAULT 'job',
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(60) DEFAULT '',
  position VARCHAR(160) DEFAULT '',
  qualification VARCHAR(190) DEFAULT '',
  experience VARCHAR(80) DEFAULT '',
  cover_letter TEXT,
  resume_key VARCHAR(255) DEFAULT '',
  resume_name VARCHAR(255) DEFAULT '',
  resume_mime VARCHAR(120) DEFAULT '',
  resume_size INT NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'new',
  notes TEXT,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_applications_created (created_at),
  INDEX idx_applications_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS certificates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  verification_code VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  authority VARCHAR(220) DEFAULT '',
  standard VARCHAR(160) DEFAULT '',
  certificate_no VARCHAR(160) DEFAULT '',
  holder VARCHAR(200) NOT NULL DEFAULT 'Luxonixstacks LLP',
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  issued_on VARCHAR(40) DEFAULT '',
  valid_until VARCHAR(40) DEFAULT '',
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS documents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  description TEXT,
  category VARCHAR(100) DEFAULT 'General',
  file_key VARCHAR(500) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(120) DEFAULT 'application/octet-stream',
  size_bytes INT NOT NULL DEFAULT 0,
  visibility VARCHAR(30) NOT NULL DEFAULT 'requestable',
  uploaded_by INT,
  download_count INT NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_documents_visibility (visibility)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS download_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(40) NOT NULL UNIQUE,
  document_id INT NOT NULL,
  requester_name VARCHAR(160) NOT NULL,
  requester_email VARCHAR(190) NOT NULL,
  requester_phone VARCHAR(60) DEFAULT '',
  organization VARCHAR(190) DEFAULT '',
  purpose TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  token VARCHAR(128) DEFAULT '',
  token_hash VARCHAR(128) DEFAULT '',
  token_expires_at VARCHAR(40) DEFAULT '',
  download_count INT NOT NULL DEFAULT 0,
  max_downloads INT NOT NULL DEFAULT 3,
  reviewed_by INT,
  reviewer_name VARCHAR(160) DEFAULT '',
  reviewed_at VARCHAR(40) DEFAULT '',
  rejection_reason TEXT,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_requests_status (status),
  INDEX idx_requests_document (document_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  type VARCHAR(40) NOT NULL DEFAULT 'Full-time',
  department VARCHAR(120) DEFAULT '',
  location VARCHAR(160) DEFAULT 'Salem, Tamil Nadu',
  description TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS mails (
  id INT AUTO_INCREMENT PRIMARY KEY,
  to_email VARCHAR(190) NOT NULL,
  subject VARCHAR(300) NOT NULL,
  body LONGTEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'queued',
  error TEXT,
  related_type VARCHAR(60) DEFAULT '',
  related_id VARCHAR(80) DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  sent_at VARCHAR(40) DEFAULT '',
  INDEX idx_mails_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  user_name VARCHAR(160) DEFAULT '',
  action VARCHAR(120) NOT NULL,
  entity VARCHAR(80) DEFAULT '',
  entity_id VARCHAR(80) DEFAULT '',
  details TEXT,
  ip VARCHAR(80) DEFAULT '',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS internship_certificates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  certificate_number VARCHAR(80) NOT NULL UNIQUE,
  reference_number VARCHAR(80) NOT NULL UNIQUE,
  candidate_name VARCHAR(160) NOT NULL,
  mobile VARCHAR(30) NOT NULL,
  email VARCHAR(190) NOT NULL DEFAULT '',
  program VARCHAR(220) NOT NULL DEFAULT '',
  start_date VARCHAR(40) DEFAULT '',
  end_date VARCHAR(40) DEFAULT '',
  issued_on VARCHAR(40) DEFAULT '',
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  notes TEXT,
  certificate_file_key VARCHAR(500) DEFAULT '',
  certificate_file_name VARCHAR(255) DEFAULT '',
  certificate_file_mime VARCHAR(120) DEFAULT '',
  certificate_file_size INT NOT NULL DEFAULT 0,
  offer_letter_file_key VARCHAR(500) DEFAULT '',
  offer_letter_file_name VARCHAR(255) DEFAULT '',
  offer_letter_file_mime VARCHAR(120) DEFAULT '',
  offer_letter_file_size INT NOT NULL DEFAULT 0,
  approval_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  approved_at VARCHAR(40) DEFAULT '',
  approved_by INT,
  approved_by_name VARCHAR(160) DEFAULT '',
  certificate_emailed_at VARCHAR(40) DEFAULT '',
  created_by INT,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_internship_cert_number (certificate_number),
  UNIQUE KEY uq_internship_reference (reference_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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

CREATE TABLE IF NOT EXISTS internship_otps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  certificate_id INT NOT NULL,
  mobile VARCHAR(30) NOT NULL,
  email VARCHAR(190) NOT NULL DEFAULT '',
  otp_hash VARCHAR(255) NOT NULL,
  expires_at VARCHAR(40) NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  consumed TINYINT NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_internship_otps_cert (certificate_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(20) NOT NULL DEFAULT 'software',
  name VARCHAR(200) NOT NULL,
  description TEXT,
  price_label VARCHAR(80) DEFAULT '',
  price_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  features TEXT,
  availability VARCHAR(80) DEFAULT 'Available',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  sort_order INT NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;



CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  location VARCHAR(160) DEFAULT '',
  image_key VARCHAR(500) DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  sort_order INT NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
