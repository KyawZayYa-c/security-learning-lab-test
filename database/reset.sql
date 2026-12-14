-- ============================================================================
--  Cybersecurity Vulnerability Training Lab — reset experiment data
--
--  Deletes rows created by your experiments so the lab starts clean.
--  It does NOT drop the schema, tables, users, or grants.
--
--  Run as an administrator (root), then run setup.sql again to restore the
--  dummy seed rows (setup.sql uses INSERT IGNORE, so re-running is safe).
--
--  NOTE: uploaded files on disk are not SQL rows. Delete the contents of
--  server/src/storage/uploads/ manually if you want those removed too.
-- ============================================================================

USE security_lab;

-- Child table first (foreign key), then parents.
DELETE FROM lab07_secrets;
DELETE FROM lab07_accounts;
DELETE FROM lab06_profiles;
DELETE FROM lab06_users;
DELETE FROM lab04_comments;
DELETE FROM lab03_files;
DELETE FROM lab02_registrations;
DELETE FROM lab01_users;
DELETE FROM lab_progress;

-- Re-insert the dummy seed rows (safe: INSERT IGNORE never duplicates).
INSERT IGNORE INTO lab01_users (id, username, password_plain, role, display_name) VALUES
  (1, 'alice',   'Password123!', 'student', 'Alice Aung'),
  (2, 'bob',     'hunter2',      'student', 'Bob Ba'),
  (3, 'teacher', 'TeachMe123!',  'teacher', 'Daw Teacher'),
  (4, 'admin',   'AdminPass123!','admin',   'U Admin');

INSERT IGNORE INTO lab02_registrations (id, full_name, email, age, bio) VALUES
  (1, 'Example Learner', 'learner@example.com', '25', 'Sample row inserted by reset.sql.');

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

SELECT 'lab01_users'       AS table_name, COUNT(*) AS rows_now FROM lab01_users
UNION ALL SELECT 'lab02_registrations', COUNT(*) FROM lab02_registrations
UNION ALL SELECT 'lab03_files',         COUNT(*) FROM lab03_files
UNION ALL SELECT 'lab04_comments',      COUNT(*) FROM lab04_comments
UNION ALL SELECT 'lab06_users',         COUNT(*) FROM lab06_users
UNION ALL SELECT 'lab06_profiles',      COUNT(*) FROM lab06_profiles
UNION ALL SELECT 'lab07_accounts',      COUNT(*) FROM lab07_accounts
UNION ALL SELECT 'lab07_secrets',       COUNT(*) FROM lab07_secrets
UNION ALL SELECT 'lab_progress',        COUNT(*) FROM lab_progress;
