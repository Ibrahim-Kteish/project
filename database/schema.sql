CREATE DATABASE IF NOT EXISTS what_we_eating
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE what_we_eating;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  banned_at TIMESTAMP NULL,
  auth_version INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE admins (
  user_id INT UNSIGNED PRIMARY KEY,
  granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE ingredients (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  is_staple TINYINT(1) NOT NULL DEFAULT 0,
  parent_id INT UNSIGNED NULL,
  FOREIGN KEY (parent_id) REFERENCES ingredients (id) ON DELETE SET NULL
);

CREATE TABLE ingredient_aliases (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ingredient_id INT UNSIGNED NOT NULL,
  alias VARCHAR(100) NOT NULL UNIQUE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE
);

CREATE TABLE ingredient_groups (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  tier TINYINT UNSIGNED NOT NULL,
  CONSTRAINT chk_group_tier CHECK (tier IN (1, 2))
);

CREATE TABLE ingredient_group_members (
  group_id INT UNSIGNED NOT NULL,
  ingredient_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (group_id, ingredient_id),
  FOREIGN KEY (group_id) REFERENCES ingredient_groups (id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE
);

CREATE TABLE restricted_ingredients (
  ingredient_id INT UNSIGNED NOT NULL,
  kind ENUM('ingredient', 'family') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ingredient_id, kind),
  FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE
);

CREATE TABLE restricted_groups (
  group_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (group_id),
  FOREIGN KEY (group_id) REFERENCES ingredient_groups (id) ON DELETE CASCADE
);

CREATE TABLE substitutions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  required_ingredient_id INT UNSIGNED NOT NULL,
  substitute_ingredient_id INT UNSIGNED NOT NULL,
  level TINYINT UNSIGNED NOT NULL,
  note VARCHAR(255) NULL,
  UNIQUE KEY uq_substitution (required_ingredient_id, substitute_ingredient_id),
  FOREIGN KEY (required_ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE,
  FOREIGN KEY (substitute_ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE,
  CONSTRAINT chk_sub_level CHECK (level IN (1, 2))
);

CREATE TABLE pantry_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  ingredient_id INT UNSIGNED NOT NULL,
  quantity DECIMAL(10, 2) NULL,
  unit VARCHAR(20) NULL,
  added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pantry_item (user_id, ingredient_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE,
  CONSTRAINT chk_pantry_quantity CHECK (quantity >= 0)
);

CREATE TABLE user_diets (
  user_id INT UNSIGNED NOT NULL,
  diet ENUM('vegetarian', 'vegan', 'gluten_free', 'dairy_free') NOT NULL,
  PRIMARY KEY (user_id, diet),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE user_exclusions (
  user_id INT UNSIGNED NOT NULL,
  ingredient_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, ingredient_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE
);

CREATE TABLE favourites (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  spoonacular_id INT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  image_url VARCHAR(500) NULL,
  snapshot JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_favourite (user_id, spoonacular_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
