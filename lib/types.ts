// Доменные типы. Совпадают 1:1 со схемой в db/schema.sql (PostgreSQL),
// поэтому переход с JSON на БД меняет только слой lib/repository.ts.

export const CATEGORIES = [
  "Овощи",
  "Фрукты/Ягоды",
  "Мясо/Птица",
  "Рыба/Морепродукты",
  "Молочка",
  "Крупы/Макароны",
  "Бакалея/Соусы",
  "Базовые/Специи",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Ingredient {
  id: string;
  name: string;
  category: Category;
  icon: string;
  /** Базовый продукт (соль, перец, вода, масло…): считается, что он есть у всех. */
  is_basic: boolean;
}

export interface RecipeIngredient {
  ingredient_id: string;
  amount: string;
  is_optional: boolean;
}

/** Подборки «Топ блюд» по кухням. */
export const CUISINES = [
  // top — порядок «визитных карточек» кухни: при равном совпадении они идут первыми.
  { id: "kz", name: "Казахстан", flag: "🇰🇿", top: ["beshbarmak", "kuyrdak", "baursak", "manty", "plov", "sorpa", "syrne", "samsa", "kespe", "shelpek", "achichuk"] },
  { id: "uz", name: "Узбекистан", flag: "🇺🇿", top: ["plov", "lagman", "manty", "samsa", "shurpa", "dimlama", "mastava", "achichuk", "tashkent-salad"] },
  { id: "kg", name: "Кыргызстан", flag: "🇰🇬", top: ["beshbarmak", "ashlyamfu", "lagman", "kuyrdak", "manty", "oromo", "boso-lagman", "baursak", "goshnan", "ganfan", "plov", "shurpa", "sorpa", "kespe"] },
  { id: "eu", name: "Европа", flag: "🇪🇺", top: ["carbonara", "margherita", "lasagna", "paella", "tiramisu", "moussaka", "schnitzel", "french-onion-soup", "bolognese", "greek-salad", "croque-monsieur", "tortilla-espanola", "quiche-lorraine", "borscht", "goulash"] },
] as const;

export type CuisineId = (typeof CUISINES)[number]["id"];

export type Difficulty = "Легко" | "Средне";

export interface Recipe {
  id: string;
  title: string;
  description: string;
  prep_time_minutes: number;
  difficulty: Difficulty;
  /** ккал на порцию, посчитаны по составу (npm run nutrition). */
  calories: number;
  /** Белки, жиры, углеводы на порцию, г. */
  protein?: number;
  fat?: number;
  carbs?: number;
  servings: number;
  ingredients_list: RecipeIngredient[];
  /** Кухни, к которым относится блюдо (одно блюдо может быть общим, например бешбармак). */
  cuisines?: CuisineId[];
  /** Страна происхождения для европейских блюд: «Италия», «Франция»… */
  origin?: string;
  /** Шаги. Если в тексте есть время («варить 8 минут»), UI покажет таймер. */
  steps: string[];
}
