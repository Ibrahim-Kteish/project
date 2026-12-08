USE what_we_eating;

SELECT COUNT(*) AS ingredient_rows
FROM ingredients;

SELECT COUNT(*) AS ingredient_group_rows
FROM ingredient_groups;

CREATE TABLE IF NOT EXISTS restricted_ingredients (
  ingredient_id INT UNSIGNED NOT NULL,
  kind ENUM('ingredient', 'family') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ingredient_id, kind),
  FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS restricted_groups (
  group_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (group_id),
  FOREIGN KEY (group_id) REFERENCES ingredient_groups (id) ON DELETE CASCADE
);

SELECT kind, COUNT(*) AS restriction_rows
FROM restricted_ingredients
GROUP BY kind;

SELECT COUNT(*) AS group_restriction_rows
FROM restricted_groups;
