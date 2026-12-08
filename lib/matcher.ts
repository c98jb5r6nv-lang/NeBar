// Алгоритм подбора рецептов. Чистые функции без побочных эффектов и без ИИ:
// работают одинаково в браузере, в API-роуте и в тестах.

import { CUISINES, type CuisineId, type Ingredient, type Recipe } from "./types";

export type MatchGroup = "ready" | "almost";

export interface IngredientStatus {
  ingredient_id: string;
  amount: string;
  is_optional: boolean;
  is_basic: boolean;
  /** Есть у пользователя (выбран или базовый). */
  have: boolean;
}

export interface RecipeMatch {
  recipe: Recipe;
  /** Процент совпадения обязательных (небазовых) ингредиентов, 0–100. */
  matchPercent: number;
  matchedRequired: number;
  totalRequired: number;
  /** Обязательные ингредиенты, которых не хватает. */
  missing: string[];
  ingredients: IngredientStatus[];
  group: MatchGroup;
}

export interface MatchOptions {
  /** Сколько недостающих продуктов допускаем во второй группе. По умолчанию 2. */
  maxMissing?: number;
  /** Ограничение по времени готовки, минут. */
  maxTimeMinutes?: number | null;
  /** Показывать только рецепты со 100% совпадением. */
  onlyFullMatch?: boolean;
}

export interface MatchResult {
  ready: RecipeMatch[];
  almost: RecipeMatch[];
}

/**
 * Считает совпадение одного рецепта.
 * Базовые продукты (соль, вода, масло…) считаются имеющимися и НЕ участвуют
 * в проценте — иначе «соль + вода» давали бы ложные 50% любому рецепту.
 * Опциональные продукты тоже не участвуют в проценте.
 */
export function scoreRecipe(
  recipe: Recipe,
  selected: ReadonlySet<string>,
  basicIds: ReadonlySet<string>,
): Omit<RecipeMatch, "group"> {
  let matchedRequired = 0;
  let totalRequired = 0;
  const missing: string[] = [];

  const ingredients: IngredientStatus[] = recipe.ingredients_list.map((ri) => {
    const isBasic = basicIds.has(ri.ingredient_id);
    const have = isBasic || selected.has(ri.ingredient_id);
    if (!ri.is_optional && !isBasic) {
      totalRequired += 1;
      if (have) matchedRequired += 1;
      else missing.push(ri.ingredient_id);
    }
    return { ...ri, is_basic: isBasic, have };
  });

  // Рецепт только из базовых продуктов можно приготовить всегда.
  const matchPercent =
    totalRequired === 0 ? 100 : Math.round((matchedRequired / totalRequired) * 100);

  return { recipe, matchPercent, matchedRequired, totalRequired, missing, ingredients };
}

/** Сортировка: % совпадения ↓, затем время готовки ↑, затем название (стабильно). */
export function compareMatches(a: RecipeMatch, b: RecipeMatch): number {
  return (
    b.matchPercent - a.matchPercent ||
    a.recipe.prep_time_minutes - b.recipe.prep_time_minutes ||
    a.recipe.title.localeCompare(b.recipe.title, "ru")
  );
}

/**
 * Главная функция: подбирает и ранжирует рецепты по выбранным продуктам.
 *  - ready:  все обязательные продукты есть (100%).
 *  - almost: не хватает 1..maxMissing продуктов и хотя бы один продукт совпал
 *            (чтобы при пустом холодильнике не показывать «почти всё»).
 */
export function matchRecipes(
  recipes: readonly Recipe[],
  ingredients: readonly Ingredient[],
  selectedIngredientIds: readonly string[],
  options: MatchOptions = {},
): MatchResult {
  const { maxMissing = 2, maxTimeMinutes = null, onlyFullMatch = false } = options;
  const selected = new Set(selectedIngredientIds);
  const basicIds = new Set(ingredients.filter((i) => i.is_basic).map((i) => i.id));

  const ready: RecipeMatch[] = [];
  const almost: RecipeMatch[] = [];

  for (const recipe of recipes) {
    if (maxTimeMinutes != null && recipe.prep_time_minutes > maxTimeMinutes) continue;

    const score = scoreRecipe(recipe, selected, basicIds);
    const missingCount = score.missing.length;

    if (missingCount === 0) {
      // Без выбранных продуктов «готовы» только рецепты из одних базовых.
      if (score.totalRequired > 0 && score.matchedRequired === 0) continue;
      ready.push({ ...score, group: "ready" });
    } else if (!onlyFullMatch && missingCount <= maxMissing && score.matchedRequired > 0) {
      almost.push({ ...score, group: "almost" });
    }
  }

  ready.sort(compareMatches);
  almost.sort(compareMatches);
  return { ready, almost };
}

/**
 * Подборка «Топ блюд» одной кухни: показываем ВСЕ блюда кухни, даже если
 * продуктов не хватает, но ранжируем по тому же правилу (% ↓, время ↑).
 */
export function rankCuisine(
  recipes: readonly Recipe[],
  ingredients: readonly Ingredient[],
  selectedIngredientIds: readonly string[],
  cuisine: CuisineId,
  options: Pick<MatchOptions, "maxTimeMinutes" | "onlyFullMatch"> = {},
): RecipeMatch[] {
  const { maxTimeMinutes = null, onlyFullMatch = false } = options;
  const selected = new Set(selectedIngredientIds);
  const basicIds = new Set(ingredients.filter((i) => i.is_basic).map((i) => i.id));
  const top: readonly string[] = CUISINES.find((c) => c.id === cuisine)?.top ?? [];
  const rank = (id: string) => (top.indexOf(id) === -1 ? top.length : top.indexOf(id));
  return recipes
    .filter((r) => r.cuisines?.includes(cuisine))
    .filter((r) => maxTimeMinutes == null || r.prep_time_minutes <= maxTimeMinutes)
    .map((r): RecipeMatch => {
      const score = scoreRecipe(r, selected, basicIds);
      return { ...score, group: score.missing.length === 0 ? "ready" : "almost" };
    })
    .filter((m) => !onlyFullMatch || m.missing.length === 0)
    // % совпадения ↓, затем «визитные карточки» кухни, затем время ↑
    .sort((a, b) => b.matchPercent - a.matchPercent || rank(a.recipe.id) - rank(b.recipe.id) || compareMatches(a, b));
}

/**
 * Достаёт длительность таймера из текста шага: «Варите 8 минут» → 480 c.
 * Диапазон «3–4 минуты» → берём верхнюю границу. Поддерживает часы и секунды.
 * Возвращает null, если времени в шаге нет.
 */
export function parseStepTimer(step: string): number | null {
  const re =
    /(\d+(?:[.,]\d+)?)(?:\s*[–—-]\s*(\d+(?:[.,]\d+)?))?\s*(час(?:а|ов)?|минут[уы]?|мин\.?(?![а-яё])|секунд[уы]?|сек\.?(?![а-яё]))/i;
  const m = step.match(re);
  if (!m) return null;
  const value = parseFloat((m[2] ?? m[1]).replace(",", "."));
  const unit = m[3].toLowerCase();
  const mult = unit.startsWith("ч") ? 3600 : unit.startsWith("с") ? 1 : 60;
  const seconds = Math.round(value * mult);
  return seconds > 0 ? seconds : null;
}

/** Простой поиск продуктов по названию (регистр и «ё» не важны). */
export function searchIngredients<T extends Pick<Ingredient, "name">>(
  items: readonly T[],
  query: string,
): T[] {
  const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").trim();
  const q = norm(query);
  if (!q) return [...items];
  return items.filter((i) => norm(i.name).includes(q));
}
