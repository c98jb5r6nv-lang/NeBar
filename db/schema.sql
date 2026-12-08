-- Схема PostgreSQL для переезда с JSON-сидов.
-- Поля совпадают с lib/types.ts, поэтому алгоритм (lib/matcher.ts) не меняется.

CREATE TYPE ingredient_category AS ENUM ('Овощи', 'Мясо/Птица', 'Молочка', 'Крупы/Макароны', 'Базовые/Специи');
CREATE TYPE recipe_difficulty AS ENUM ('Легко', 'Средне');

CREATE TABLE ingredients (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  category   ingredient_category NOT NULL,
  icon       TEXT NOT NULL,
  is_basic   BOOLEAN NOT NULL DEFAULT FALSE   -- соль, перец, вода, масло: есть у всех
);

CREATE TABLE recipes (
  id                 TEXT PRIMARY KEY,
  title              TEXT NOT NULL,
  description        TEXT NOT NULL,
  prep_time_minutes  INTEGER NOT NULL CHECK (prep_time_minutes > 0),
  difficulty         recipe_difficulty NOT NULL,
  calories           INTEGER NOT NULL CHECK (calories >= 0),
  protein            INTEGER,
  fat                INTEGER,
  carbs              INTEGER,
  servings           INTEGER NOT NULL DEFAULT 1,
  steps              TEXT[] NOT NULL
);

-- ingredients_list из JSON становится связующей таблицей
CREATE TABLE recipe_ingredients (
  recipe_id      TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  ingredient_id  TEXT NOT NULL REFERENCES ingredients(id),
  amount         TEXT NOT NULL,
  is_optional    BOOLEAN NOT NULL DEFAULT FALSE,
  position       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (recipe_id, ingredient_id)
);

CREATE INDEX recipe_ingredients_ingredient_idx ON recipe_ingredients (ingredient_id);
CREATE INDEX recipes_prep_time_idx ON recipes (prep_time_minutes);
