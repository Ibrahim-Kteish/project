USE what_we_eating;

-- Preflight (read-only): report the current favourite rows before any change.
SELECT COUNT(*) AS favourite_rows
FROM favourites;

-- F3: persistent favourite recipe snapshots.
-- Adds a nullable snapshot column that stores the full recipe payload
-- (ingredients, instructions, nutrition and the rest of the recipe-service
-- fields) exactly as returned at save time. NULL keeps the legacy behaviour
-- (list from the columns, detail resolved through the recipe service or the
-- offline dataset), so no existing row is rewritten.
--
-- JSON is a MariaDB alias for LONGTEXT; from MariaDB 10.4.3 the column also
-- carries an implicit CHECK (json_valid(snapshot)) so only parseable JSON can
-- be stored. Re-running this script adds nothing a second time.
ALTER TABLE favourites
  ADD COLUMN IF NOT EXISTS snapshot JSON NULL;

-- Postflight (read-only): how many favourites already carry a snapshot.
SELECT COUNT(*) AS snapshot_rows
FROM favourites
WHERE snapshot IS NOT NULL;

-- Postflight (read-only): confirm the column shape.
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'favourites'
  AND COLUMN_NAME = 'snapshot';
