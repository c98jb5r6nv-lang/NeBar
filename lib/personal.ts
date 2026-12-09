// Личное: «скоро испортится», «мне повезёт», оценки и «приготовлено».
// Всё хранится только в этом браузере (localStorage + IndexedDB для фото).

import type { Recipe } from "./types";
import type { RecipeMatch } from "./matcher";

/** Сколько продуктов «скоро испортится» блюдо использует. */
export function urgentUsed(recipe: Recipe, urgent: ReadonlySet<string>): string[] {
  if (urgent.size === 0) return [];
  return recipe.ingredients_list.map((i) => i.ingredient_id).filter((id) => urgent.has(id));
}

/** Блюда, которые спасают больше «срочных» продуктов, — вперёд. Остальной порядок сохраняем. */
export function prioritizeUrgent<M extends { recipe: Recipe }>(items: readonly M[], urgent: ReadonlySet<string>): M[] {
  if (urgent.size === 0) return [...items];
  return items
    .map((m, i) => ({ m, i, n: urgentUsed(m.recipe, urgent).length }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.m);
}

/**
 * «Мне повезёт»: случайное блюдо из того, что можно приготовить сейчас.
 * Нет готовых — из «почти», иначе из всей базы. Блюда со «срочными» продуктами в приоритете.
 */
export function pickLucky(
  ready: readonly RecipeMatch[],
  almost: readonly RecipeMatch[],
  all: readonly RecipeMatch[],
  urgent: ReadonlySet<string>,
  random: () => number = Math.random,
  avoidId?: string,
): RecipeMatch | null {
  for (const pool0 of [ready, almost, all]) {
    let pool = pool0.filter((m) => m.recipe.id !== avoidId);
    if (pool.length === 0) continue;
    const saving = pool.filter((m) => urgentUsed(m.recipe, urgent).length > 0);
    if (saving.length) pool = saving;
    return pool[Math.floor(random() * pool.length)];
  }
  return null;
}

/** id блюда → отметки времени, когда его приготовили. */
export type CookedLog = Record<string, number[]>;
export type Ratings = Record<string, number>;

export const isCookedLog = (v: unknown): v is CookedLog =>
  !!v && typeof v === "object" && Object.values(v as object).every((a) => Array.isArray(a) && a.every((x) => typeof x === "number"));
export const isRatings = (v: unknown): v is Ratings =>
  !!v && typeof v === "object" && Object.values(v as object).every((x) => typeof x === "number" && x >= 1 && x <= 5);

/** Приготовленные блюда: сначала последние. */
export function cookedOrder(log: CookedLog): string[] {
  return Object.entries(log)
    .filter(([, ts]) => ts.length > 0)
    .sort((a, b) => Math.max(...b[1]) - Math.max(...a[1]))
    .map(([id]) => id);
}

/** Личные отметки, которые нужны карточке рецепта. */
export interface Personal {
  urgent: ReadonlySet<string>;
  ratings: Ratings;
  cooked: CookedLog;
}
