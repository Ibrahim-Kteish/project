USE what_we_eating;

INSERT IGNORE INTO ingredients (name, is_staple) VALUES
  ('water', 1), ('salt', 1), ('black pepper', 1);

INSERT IGNORE INTO ingredients (name) VALUES
  ('avocado'), ('banana'), ('apple'), ('orange'), ('strawberry'), ('blueberry'), ('raspberry'),
  ('lemon'), ('lime'), ('bell pepper'), ('broccoli'), ('cabbage'), ('carrot'), ('cauliflower'),
  ('celery'), ('chickpea'), ('corn'), ('cucumber'), ('eggplant'), ('garlic'), ('green beans'),
  ('kale'), ('lettuce'), ('mushroom'), ('onion'), ('peas'), ('potato'), ('sweet potato'),
  ('spinach'), ('tomato'), ('zucchini'), ('ginger'), ('arugula'),
  ('jalapeno'), ('serrano'), ('red chili'),
  ('chicken'), ('beef'), ('pork'), ('fish'), ('shrimp'), ('turkey'), ('tofu'), ('egg'),
  ('milk'), ('butter'), ('cream'), ('sour cream'), ('yogurt'), ('greek yogurt'), ('cream cheese'), ('cheese'),
  ('chicken stock'), ('vegetable stock'), ('beef stock'), ('bouillon cube'), ('coconut milk'),
  ('sugar'), ('brown sugar'), ('honey'), ('maple syrup'), ('baking powder'), ('baking soda'),
  ('vanilla extract'), ('yeast'), ('cocoa powder'), ('breadcrumbs'), ('cornstarch'), ('flour'),
  ('oil'), ('margarine'), ('soy sauce'), ('hot sauce'), ('ketchup'), ('mustard'), ('mayonnaise'),
  ('vinegar'), ('apple cider vinegar'), ('white vinegar'), ('balsamic vinegar'),
  ('peanut'), ('peanut butter'), ('almond'), ('cashew'), ('walnuts'), ('sesame seeds'),
  ('garlic powder'), ('onion powder'), ('paprika'), ('cumin'), ('chili powder'), ('oregano'),
  ('basil'), ('thyme'), ('rosemary'), ('bay leaf'), ('curry powder'), ('cinnamon'), ('parsley'),
  ('cilantro'), ('italian seasoning'), ('red pepper flakes'),
  ('rice'), ('pasta'), ('bread'), ('tortilla'), ('noodles'), ('couscous'), ('oats'), ('quinoa'),
  ('bulgur'), ('black beans'), ('kidney beans'), ('white beans'), ('lentils');

SET @bellPepper = (SELECT id FROM ingredients WHERE name = 'bell pepper');
SET @tomato = (SELECT id FROM ingredients WHERE name = 'tomato');
SET @onion = (SELECT id FROM ingredients WHERE name = 'onion');
SET @potato = (SELECT id FROM ingredients WHERE name = 'potato');
SET @mushroom = (SELECT id FROM ingredients WHERE name = 'mushroom');
SET @chicken = (SELECT id FROM ingredients WHERE name = 'chicken');
SET @beef = (SELECT id FROM ingredients WHERE name = 'beef');
SET @pork = (SELECT id FROM ingredients WHERE name = 'pork');
SET @fish = (SELECT id FROM ingredients WHERE name = 'fish');
SET @turkey = (SELECT id FROM ingredients WHERE name = 'turkey');
SET @milk = (SELECT id FROM ingredients WHERE name = 'milk');
SET @cheese = (SELECT id FROM ingredients WHERE name = 'cheese');
SET @rice = (SELECT id FROM ingredients WHERE name = 'rice');
SET @pasta = (SELECT id FROM ingredients WHERE name = 'pasta');
SET @flour = (SELECT id FROM ingredients WHERE name = 'flour');
SET @oil = (SELECT id FROM ingredients WHERE name = 'oil');
SET @lemon = (SELECT id FROM ingredients WHERE name = 'lemon');
SET @lime = (SELECT id FROM ingredients WHERE name = 'lime');

INSERT IGNORE INTO ingredients (name, parent_id) VALUES
  ('green bell pepper', @bellPepper), ('red bell pepper', @bellPepper),
  ('roma tomato', @tomato), ('cherry tomato', @tomato), ('tomato paste', @tomato),
  ('tomato sauce', @tomato), ('canned tomato', @tomato), ('crushed tomato', @tomato),
  ('diced tomato', @tomato),
  ('yellow onion', @onion), ('white onion', @onion), ('red onion', @onion),
  ('green onion', @onion), ('pearl onion', @onion), ('shallot', @onion),
  ('russet potato', @potato), ('yukon gold potato', @potato), ('red potato', @potato),
  ('button mushroom', @mushroom), ('cremini mushroom', @mushroom),
  ('portobello mushroom', @mushroom), ('shiitake mushroom', @mushroom),
  ('chicken breast', @chicken), ('chicken thigh', @chicken), ('chicken wing', @chicken),
  ('chicken drumstick', @chicken), ('ground chicken', @chicken),
  ('ground beef', @beef), ('beef steak', @beef), ('beef roast', @beef),
  ('pork chop', @pork), ('ground pork', @pork), ('bacon', @pork), ('sausage', @pork),
  ('salmon', @fish), ('white fish', @fish), ('tuna', @fish),
  ('ground turkey', @turkey),
  ('whole milk', @milk), ('skim milk', @milk),
  ('cheddar cheese', @cheese), ('mozzarella', @cheese), ('parmesan', @cheese),
  ('feta', @cheese), ('cottage cheese', @cheese), ('ricotta', @cheese),
  ('jasmine rice', @rice), ('basmati rice', @rice), ('brown rice', @rice),
  ('spaghetti', @pasta), ('penne', @pasta), ('linguine', @pasta),
  ('fettuccine', @pasta), ('rigatoni', @pasta), ('macaroni', @pasta),
  ('all-purpose flour', @flour), ('whole wheat flour', @flour),
  ('olive oil', @oil), ('vegetable oil', @oil), ('sesame oil', @oil),
  ('lemon juice', @lemon), ('lime juice', @lime);

SET @whiteFish = (SELECT id FROM ingredients WHERE name = 'white fish');

INSERT IGNORE INTO ingredients (name, parent_id) VALUES
  ('cod', @whiteFish), ('tilapia', @whiteFish), ('haddock', @whiteFish);

INSERT IGNORE INTO ingredient_aliases (ingredient_id, alias)
SELECT i.id, x.alias
FROM (
  SELECT 'green onion' AS canonical, 'scallion' AS alias
  UNION ALL SELECT 'green onion', 'spring onion'
  UNION ALL SELECT 'eggplant', 'aubergine'
  UNION ALL SELECT 'zucchini', 'courgette'
  UNION ALL SELECT 'arugula', 'rocket'
  UNION ALL SELECT 'bell pepper', 'capsicum'
  UNION ALL SELECT 'chickpea', 'garbanzo bean'
  UNION ALL SELECT 'chickpea', 'chick pea'
  UNION ALL SELECT 'shrimp', 'prawn'
  UNION ALL SELECT 'ground beef', 'minced beef'
  UNION ALL SELECT 'chicken stock', 'chicken broth'
  UNION ALL SELECT 'vegetable stock', 'vegetable broth'
  UNION ALL SELECT 'beef stock', 'beef broth'
  UNION ALL SELECT 'corn', 'sweetcorn'
  UNION ALL SELECT 'cilantro', 'coriander'
  UNION ALL SELECT 'green bell pepper', 'green pepper'
  UNION ALL SELECT 'red bell pepper', 'red pepper'
  UNION ALL SELECT 'bulgur', 'bulgur wheat'
) x
JOIN ingredients i ON i.name = x.canonical;

INSERT IGNORE INTO ingredient_groups (name, tier) VALUES
  ('long pasta', 1), ('short pasta', 1), ('white rice', 1), ('mild white fish', 1),
  ('hot chili peppers', 1), ('button mushrooms', 1),
  ('pasta', 2), ('rice grains', 2), ('cooking mushrooms', 2), ('berries', 2),
  ('cooking stock', 2), ('onion family', 2), ('leafy greens', 2),
  ('canned tomato products', 2), ('melted cheese', 2);

INSERT IGNORE INTO ingredient_group_members (group_id, ingredient_id)
SELECT g.id, i.id
FROM (
  SELECT 'spaghetti' AS member, 'long pasta' AS groupName
  UNION ALL SELECT 'linguine', 'long pasta'
  UNION ALL SELECT 'fettuccine', 'long pasta'
  UNION ALL SELECT 'penne', 'short pasta'
  UNION ALL SELECT 'rigatoni', 'short pasta'
  UNION ALL SELECT 'macaroni', 'short pasta'
  UNION ALL SELECT 'jasmine rice', 'white rice'
  UNION ALL SELECT 'basmati rice', 'white rice'
  UNION ALL SELECT 'cod', 'mild white fish'
  UNION ALL SELECT 'tilapia', 'mild white fish'
  UNION ALL SELECT 'haddock', 'mild white fish'
  UNION ALL SELECT 'jalapeno', 'hot chili peppers'
  UNION ALL SELECT 'serrano', 'hot chili peppers'
  UNION ALL SELECT 'red chili', 'hot chili peppers'
  UNION ALL SELECT 'button mushroom', 'button mushrooms'
  UNION ALL SELECT 'cremini mushroom', 'button mushrooms'
  UNION ALL SELECT 'spaghetti', 'pasta'
  UNION ALL SELECT 'linguine', 'pasta'
  UNION ALL SELECT 'fettuccine', 'pasta'
  UNION ALL SELECT 'penne', 'pasta'
  UNION ALL SELECT 'rigatoni', 'pasta'
  UNION ALL SELECT 'macaroni', 'pasta'
  UNION ALL SELECT 'jasmine rice', 'rice grains'
  UNION ALL SELECT 'basmati rice', 'rice grains'
  UNION ALL SELECT 'brown rice', 'rice grains'
  UNION ALL SELECT 'button mushroom', 'cooking mushrooms'
  UNION ALL SELECT 'cremini mushroom', 'cooking mushrooms'
  UNION ALL SELECT 'portobello mushroom', 'cooking mushrooms'
  UNION ALL SELECT 'strawberry', 'berries'
  UNION ALL SELECT 'blueberry', 'berries'
  UNION ALL SELECT 'raspberry', 'berries'
  UNION ALL SELECT 'chicken stock', 'cooking stock'
  UNION ALL SELECT 'vegetable stock', 'cooking stock'
  UNION ALL SELECT 'beef stock', 'cooking stock'
  UNION ALL SELECT 'yellow onion', 'onion family'
  UNION ALL SELECT 'white onion', 'onion family'
  UNION ALL SELECT 'red onion', 'onion family'
  UNION ALL SELECT 'spinach', 'leafy greens'
  UNION ALL SELECT 'kale', 'leafy greens'
  UNION ALL SELECT 'canned tomato', 'canned tomato products'
  UNION ALL SELECT 'crushed tomato', 'canned tomato products'
  UNION ALL SELECT 'diced tomato', 'canned tomato products'
  UNION ALL SELECT 'cheddar cheese', 'melted cheese'
  UNION ALL SELECT 'mozzarella', 'melted cheese'
) m
JOIN ingredient_groups g ON g.name = m.groupName
JOIN ingredients i ON i.name = m.member;

INSERT IGNORE INTO substitutions (required_ingredient_id, substitute_ingredient_id, level, note)
SELECT r.id, s.id, x.level, x.note
FROM (
  SELECT 'milk' AS required, 'whole milk' AS substitute, 1 AS level, 'most recipes just mean milk' AS note
  UNION ALL SELECT 'milk', 'skim milk', 1, 'most recipes just mean milk'
  UNION ALL SELECT 'onion', 'yellow onion', 1, 'most recipes mean a standard onion'
  UNION ALL SELECT 'onion', 'white onion', 1, 'essentially the same onion'
  UNION ALL SELECT 'onion', 'red onion', 2, 'slightly sweeter, fine once cooked'
  UNION ALL SELECT 'butter', 'margarine', 2, 'one-to-one swap'
  UNION ALL SELECT 'butter', 'olive oil', 2, 'use slightly less when sauteing'
  UNION ALL SELECT 'lemon juice', 'lime juice', 2, 'similar acidity'
  UNION ALL SELECT 'cilantro', 'parsley', 2, 'different flavor, similar role'
  UNION ALL SELECT 'sugar', 'honey', 2, 'reduce other liquids slightly'
  UNION ALL SELECT 'sour cream', 'yogurt', 2, 'plain yogurt, best unheated'
  UNION ALL SELECT 'ground beef', 'ground turkey', 2, 'leaner and milder'
  UNION ALL SELECT 'olive oil', 'vegetable oil', 2, 'more neutral flavor'
  UNION ALL SELECT 'tomato', 'canned tomato', 2, 'works in cooked sauces'
) x
JOIN ingredients r ON r.name = x.required
JOIN ingredients s ON s.name = x.substitute;

SET @riceFamily = (SELECT id FROM ingredients WHERE name = 'rice');

INSERT IGNORE INTO ingredients (name, parent_id) VALUES ('sushi rice', @riceFamily);
INSERT IGNORE INTO ingredients (name) VALUES ('nori'), ('cream of mushroom soup');

INSERT IGNORE INTO ingredient_aliases (ingredient_id, alias)
SELECT i.id, x.alias
FROM (
  SELECT 'cucumber' AS canonical, 'japanese cucumber' AS alias
  UNION ALL SELECT 'salt', 'sea salt'
  UNION ALL SELECT 'salt', 'table salt'
  UNION ALL SELECT 'cilantro', 'coriander leaves'
  UNION ALL SELECT 'red pepper flakes', 'chili flakes'
  UNION ALL SELECT 'parmesan', 'parmigiano reggiano'
  UNION ALL SELECT 'beef roast', 'rump beef roast'
  UNION ALL SELECT 'nori', 'of nori'
  UNION ALL SELECT 'nori', 'nori sheets'
  UNION ALL SELECT 'cream of mushroom soup', 'cream of mushroom'
  UNION ALL SELECT 'cream of mushroom soup', 'mushroom soup'
  UNION ALL SELECT 'corn', 'sweet corn'
  UNION ALL SELECT 'bouillon cube', 'stock cube'
) x
JOIN ingredients i ON i.name = x.canonical;

SET @pastaFamily = (SELECT id FROM ingredients WHERE name = 'pasta');

INSERT IGNORE INTO ingredients (name, parent_id) VALUES ('ziti', @pastaFamily);

INSERT IGNORE INTO ingredient_aliases (ingredient_id, alias)
SELECT i.id, x.alias
FROM (
  SELECT 'beef steak' AS canonical, 'steak' AS alias
  UNION ALL SELECT 'beef steak', 'filet'
  UNION ALL SELECT 'beef steak', 'filet mignon'
) x
JOIN ingredients i ON i.name = x.canonical;

INSERT IGNORE INTO ingredient_group_members (group_id, ingredient_id)
SELECT g.id, i.id
FROM ingredient_groups g
JOIN ingredients i ON i.name = 'ziti'
WHERE g.name = 'pasta';

INSERT IGNORE INTO substitutions (required_ingredient_id, substitute_ingredient_id, level, note)
SELECT r.id, s.id, x.level, x.note
FROM (
  SELECT 'chicken' AS required, 'chicken breast' AS substitute, 1 AS level, 'perfect when a recipe just says chicken' AS note
  UNION ALL SELECT 'chicken', 'chicken thigh', 1, 'perfect when a recipe just says chicken'
  UNION ALL SELECT 'chicken', 'chicken drumstick', 1, 'works when the recipe just says chicken'
  UNION ALL SELECT 'chicken', 'chicken wing', 2, 'on-the-bone pieces change the result'
  UNION ALL SELECT 'chicken', 'ground chicken', 2, 'different texture, cook fully'
  UNION ALL SELECT 'pasta', 'spaghetti', 1, 'any long shape works'
  UNION ALL SELECT 'pasta', 'linguine', 1, 'any long shape works'
  UNION ALL SELECT 'pasta', 'fettuccine', 1, 'any long shape works'
  UNION ALL SELECT 'pasta', 'ziti', 2, 'shape changes the bite'
  UNION ALL SELECT 'pasta', 'penne', 2, 'shape changes the bite'
  UNION ALL SELECT 'pasta', 'rigatoni', 2, 'shape changes the bite'
  UNION ALL SELECT 'pasta', 'macaroni', 2, 'shape changes the bite'
  UNION ALL SELECT 'rice', 'jasmine rice', 1, 'fluffy rice works in most dishes'
  UNION ALL SELECT 'rice', 'basmati rice', 1, 'fluffy rice works in most dishes'
  UNION ALL SELECT 'rice', 'brown rice', 2, 'nuttier and chewier texture'
  UNION ALL SELECT 'beef', 'beef steak', 1, 'any beef cut works when a recipe just says beef'
  UNION ALL SELECT 'beef', 'beef roast', 1, 'any beef cut works when a recipe just says beef'
  UNION ALL SELECT 'beef', 'ground beef', 2, 'different texture, still works in most dishes'
  UNION ALL SELECT 'fish', 'white fish', 1, 'any mild fish works'
  UNION ALL SELECT 'fish', 'salmon', 1, 'richer flavor but works'
  UNION ALL SELECT 'fish', 'tuna', 2, 'stronger flavor, drier result'
  UNION ALL SELECT 'white fish', 'cod', 1, 'mild white fish'
  UNION ALL SELECT 'white fish', 'tilapia', 1, 'mild white fish'
  UNION ALL SELECT 'white fish', 'haddock', 1, 'mild white fish'
  UNION ALL SELECT 'mushroom', 'button mushroom', 1, 'everyday mushrooms'
  UNION ALL SELECT 'mushroom', 'cremini mushroom', 1, 'everyday mushrooms'
  UNION ALL SELECT 'mushroom', 'portobello mushroom', 2, 'bigger and meatier'
  UNION ALL SELECT 'mushroom', 'shiitake mushroom', 2, 'distinctive flavor'
  UNION ALL SELECT 'tomato', 'roma tomato', 1, 'solid cooking tomato'
  UNION ALL SELECT 'tomato', 'cherry tomato', 2, 'sweeter, slice smaller'
  UNION ALL SELECT 'cheese', 'cheddar cheese', 2, 'melts well, changes flavor'
  UNION ALL SELECT 'cheese', 'mozzarella', 2, 'melts well, milder flavor'
  UNION ALL SELECT 'cheese', 'parmesan', 2, 'salty note, use grated'
  UNION ALL SELECT 'potato', 'russet potato', 2, 'starchy, good for mashing'
  UNION ALL SELECT 'potato', 'yukon gold potato', 2, 'waxy, holds shape'
  UNION ALL SELECT 'potato', 'red potato', 2, 'waxy, holds shape'
  UNION ALL SELECT 'oil', 'olive oil', 1, 'any oil works for most cooking'
  UNION ALL SELECT 'oil', 'vegetable oil', 1, 'any oil works for most cooking'
  UNION ALL SELECT 'oil', 'sesame oil', 2, 'strong flavor, use less'
  UNION ALL SELECT 'flour', 'all-purpose flour', 1, 'the default flour'
  UNION ALL SELECT 'flour', 'whole wheat flour', 2, 'denser result'
  UNION ALL SELECT 'bell pepper', 'green bell pepper', 1, 'the standard bell pepper'
  UNION ALL SELECT 'bell pepper', 'red bell pepper', 2, 'sweeter'
  UNION ALL SELECT 'pork', 'pork chop', 2, 'works when sliced'
  UNION ALL SELECT 'pork', 'ground pork', 2, 'different texture'
) x
JOIN ingredients r ON r.name = x.required
JOIN ingredients s ON s.name = x.substitute;

INSERT IGNORE INTO users (username, password_hash) VALUES
  ('demo_admin', '$2b$10$ovqIUYyQxG3RGr85gJU2VOMLnxVUoNvvZUZZlx2rf3swCn5z0cm9C');

INSERT IGNORE INTO admins (user_id)
SELECT id FROM users WHERE username = 'demo_admin';
