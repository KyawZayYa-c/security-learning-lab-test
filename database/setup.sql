-- ============================================================================
--  Cybersecurity Vulnerability Training Lab — database setup
--  Run this ONCE as a MySQL administrator (root) in MySQL Workbench.
--
--  BEFORE RUNNING:
--    1. Replace every occurrence of  __LAB_DB_PASSWORD__  (there are 6:
--       3 CREATE USER + 3 ALTER USER) with the password you want for `lab_app`.
--       Use letters, digits, and _ - . only (no quotes, 16+ characters).
--    2. Run the whole script (Workbench: lightning bolt, or File > Run SQL Script).
--    3. Put the SAME password into server/.env as DB_PASSWORD.
--
--  This script is idempotent: running it again will not drop data or duplicate
--  seed rows. It creates only the `security_lab` schema and its tables.
--
--  All accounts and rows below are FAKE training data. Never put real personal
--  data or real credentials in this database.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Database and application account
-- ---------------------------------------------------------------------------
CREATE DATABASE IF NOT EXISTS security_lab
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

-- The app connects over loopback; create accounts for both host spellings so
-- MySQL host matching cannot surprise you.
CREATE USER IF NOT EXISTS 'lab_app'@'localhost' IDENTIFIED BY '__LAB_DB_PASSWORD__';
CREATE USER IF NOT EXISTS 'lab_app'@'127.0.0.1' IDENTIFIED BY '__LAB_DB_PASSWORD__';
CREATE USER IF NOT EXISTS 'lab_app'@'::1'         IDENTIFIED BY '__LAB_DB_PASSWORD__';

-- Keep the password in sync if the account already existed.
ALTER USER 'lab_app'@'localhost' IDENTIFIED BY '__LAB_DB_PASSWORD__';
ALTER USER 'lab_app'@'127.0.0.1' IDENTIFIED BY '__LAB_DB_PASSWORD__';
ALTER USER 'lab_app'@'::1'       IDENTIFIED BY '__LAB_DB_PASSWORD__';

-- Least privilege: data only, on this schema only. No DDL, no other schemas.
GRANT SELECT, INSERT, UPDATE, DELETE ON security_lab.* TO 'lab_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON security_lab.* TO 'lab_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON security_lab.* TO 'lab_app'@'::1';

USE security_lab;

-- ---------------------------------------------------------------------------
-- 2. Lab 01 — SQL Injection
--    Deliberately plaintext dummy passwords: this lab isolates SQLi only.
--    Password hashing is Lab 07's lesson.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab01_users (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username       VARCHAR(50)  NOT NULL,
  password_plain VARCHAR(100) NOT NULL,
  role           ENUM('student','teacher','admin') NOT NULL DEFAULT 'student',
  display_name   VARCHAR(100) NOT NULL,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lab01_username (username)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 3. Lab 02 — Lack of Input Validation
--    `age` is VARCHAR on purpose: the vulnerable endpoint can store "abc"
--    (or a 10,000-character value) so you can observe invalid data in the DB.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab02_registrations (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name  VARCHAR(255) NOT NULL,
  email      VARCHAR(255) NOT NULL,
  age        VARCHAR(20)  NULL,
  bio        TEXT         NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 4. Lab 03 — Unrestricted File Upload
--    Metadata only. Bytes live on disk under server/src/storage/uploads/.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab03_files (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  original_name      VARCHAR(255) NOT NULL,
  stored_name        VARCHAR(120) NOT NULL,
  extension          VARCHAR(20)  NOT NULL,
  declared_mime      VARCHAR(120) NULL,
  detected_mime      VARCHAR(120) NULL,
  size_bytes         INT UNSIGNED NOT NULL,
  mode               ENUM('vulnerable','secure') NOT NULL,
  validation_summary VARCHAR(255) NULL,
  created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lab03_stored_name (stored_name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 5. Lab 04 — Cross-Site Scripting
--    One comment table for both modes: the same stored payload is rendered
--    raw in vulnerable mode and escaped in secure mode. That is the lesson.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab04_comments (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  author     VARCHAR(80)  NOT NULL DEFAULT 'guest',
  body       TEXT         NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 6. Lab 06 — Missing Authorization / IDOR
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab06_users (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username       VARCHAR(50)  NOT NULL,
  password_plain VARCHAR(100) NOT NULL,
  role           ENUM('admin','user') NOT NULL DEFAULT 'user',
  display_name   VARCHAR(100) NOT NULL,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lab06_username (username)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lab06_profiles (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NOT NULL,
  full_name    VARCHAR(100) NOT NULL,
  email        VARCHAR(190) NOT NULL,
  phone        VARCHAR(40)  NULL,
  address      VARCHAR(255) NULL,
  private_note VARCHAR(255) NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lab06_profiles_user (user_id),
  CONSTRAINT fk_lab06_profile_user
    FOREIGN KEY (user_id) REFERENCES lab06_users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 7. Lab 07 — Unencrypted Data
--    Vulnerable demo rows store plaintext; secure demo rows store bcrypt.
--    lab07_secrets stores AES-256-GCM output as base64 text for display.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab07_accounts (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username       VARCHAR(50)  NOT NULL,
  password_plain VARCHAR(100) NULL,
  password_hash  VARCHAR(100) NULL,
  storage_kind   ENUM('plaintext','bcrypt') NOT NULL,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lab07_username (username),
  CONSTRAINT chk_lab07_storage CHECK (
    (storage_kind = 'plaintext' AND password_plain IS NOT NULL)
    OR (storage_kind = 'bcrypt' AND password_hash IS NOT NULL)
  )
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lab07_secrets (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  label          VARCHAR(80)  NOT NULL,
  ciphertext_b64 TEXT         NOT NULL,
  iv_b64         VARCHAR(64)  NOT NULL,
  auth_tag_b64   VARCHAR(64)  NOT NULL,
  algorithm      VARCHAR(30)  NOT NULL DEFAULT 'aes-256-gcm',
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 8. Learning progress (dashboard)
--    One row per completed lab. The app only ever INSERTs/DELETEs here; it
--    never touches the schema.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lab_progress (
  lab_id       VARCHAR(30) NOT NULL,
  score        TINYINT UNSIGNED NULL,
  completed_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (lab_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- 9. Dummy seed data (INSERT IGNORE = safe to re-run, never overwrites)
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO lab01_users (id, username, password_plain, role, display_name) VALUES
  (1, 'alice',   'Password123!', 'student', 'Alice Aung'),
  (2, 'bob',     'hunter2',      'student', 'Bob Ba'),
  (3, 'teacher', 'TeachMe123!',  'teacher', 'Daw Teacher'),
  (4, 'admin',   'AdminPass123!','admin',   'U Admin');

INSERT IGNORE INTO lab02_registrations (id, full_name, email, age, bio) VALUES
  (1, 'Example Learner', 'learner@example.com', '25', 'Sample row inserted by setup.sql.');

INSERT IGNORE INTO lab04_comments (id, author, body) VALUES
  (1, 'Lab Guide', 'Welcome to the XSS lab. Add a harmless payload in Vulnerable Mode to see the difference.'),
  (2, 'Alice',     'This is an ordinary comment. It should always be displayed as text.');

INSERT IGNORE INTO lab06_users (id, username, password_plain, role, display_name) VALUES
  (1, 'alice', 'Alice123!', 'user',  'Alice Aung'),
  (2, 'bob',   'Bob123!',   'user',  'Bob Ba'),
  (3, 'admin', 'Admin123!', 'admin', 'U Admin');

INSERT IGNORE INTO lab06_profiles (id, user_id, full_name, email, phone, address, private_note) VALUES
  (1, 1, 'Alice Aung', 'alice@example.com', '09-000-000-001', 'No. 1 Example Street', 'Alice private note: locker 1111'),
  (2, 2, 'Bob Ba',     'bob@example.com',   '09-000-000-002', 'No. 2 Example Street', 'Bob private note: locker 2222'),
  (3, 3, 'U Admin',    'admin@example.com', '09-000-000-003', 'No. 3 Example Street', 'Admin private note: locker 3333');

-- ---------------------------------------------------------------------------
-- 10. Verification (read-only; should return one row per check)
-- ---------------------------------------------------------------------------
SELECT 'database' AS check_name, SCHEMA_NAME AS value
FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = 'security_lab'
UNION ALL
SELECT 'app_user', CONCAT(user, '@', host)
FROM mysql.user WHERE user = 'lab_app'
UNION ALL
SELECT 'tables', CAST(COUNT(*) AS CHAR)
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'security_lab' AND TABLE_TYPE = 'BASE TABLE'
UNION ALL
SELECT 'lab01_seed_rows', CAST(COUNT(*) AS CHAR) FROM security_lab.lab01_users
UNION ALL
SELECT 'lab06_seed_rows', CAST(COUNT(*) AS CHAR) FROM security_lab.lab06_users;

-- Expected: database=security_lab, app_user=lab_app@localhost / @127.0.0.1 / @::1,
-- tables=9, lab01_seed_rows=4, lab06_seed_rows=3.
