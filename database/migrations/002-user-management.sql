USE what_we_eating;

SELECT COUNT(*) AS users_rows
FROM users;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS banned_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS auth_version INT UNSIGNED NOT NULL DEFAULT 1;

SELECT banned_at, auth_version, COUNT(*) AS users_rows
FROM users
GROUP BY banned_at, auth_version;
