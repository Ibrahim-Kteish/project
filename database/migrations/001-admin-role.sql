USE what_we_eating;

CREATE TABLE IF NOT EXISTS admins (
  user_id INT UNSIGNED PRIMARY KEY,
  granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

SELECT quantity, COUNT(*) AS rows_affected
FROM pantry_items
WHERE quantity < 0;

ALTER TABLE pantry_items ADD CONSTRAINT IF NOT EXISTS chk_pantry_quantity CHECK (quantity >= 0);
