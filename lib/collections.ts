// Тематические подборки: праздники, «за 15 минут» и детское меню.

import type { Ingredient, Recipe } from "./types";
import { compareMatches, scoreRecipe, type RecipeMatch } from "./matcher";

/** Праздничные столы. Порядок блюд — от главного к дополнительным. */
export const HOLIDAYS = [
  { id: "nauryz", icon: "🌷", ids: ["nauryz-kozhe", "beshbarmak", "baursak", "shelpek", "kuyrdak", "samsa", "sorpa", "syrne", "chak-chak", "achichuk"] },
  { id: "kurban", icon: "🐑", ids: ["beshbarmak", "kuyrdak", "sorpa", "syrne", "plov", "shurpa", "manty", "baursak", "shelpek", "achichuk"] },
  { id: "toy", icon: "🎉", ids: ["beshbarmak", "plov", "manty", "baursak", "chak-chak", "kuyrdak", "samsa", "lagman", "achichuk", "tashkent-salad", "korean-carrot", "olivier", "herring-under-fur", "crab-salad"] },
  { id: "newyear", icon: "🎄", ids: ["olivier", "herring-under-fur", "meat-french", "crab-salad", "chicken-potatoes-oven", "deviled-eggs", "salmon-rolls", "lavash-crab-roll", "vinaigrette", "beet-garlic-salad", "honey-soy-wings", "condensed-milk-cake", "tiramisu"] },
  // Ауызашар: после фиников и воды — горячая сорпа или суп, затем основное блюдо.
  { id: "iftar", icon: "🌙", ids: ["sorpa", "shurpa", "lentil-soup", "mastava", "samsa", "plov", "manty", "lagman", "beshbarmak", "baursak", "achichuk", "fruit-salad", "chak-chak"] },
] as const;

export type HolidayId = (typeof HOLIDAYS)[number]["id"];
export const isHoliday = (v: unknown): v is HolidayId => HOLIDAYS.some((h) => h.id === v);

/** «Блюда за 15 минут». */
export const QUICK_MAX_MIN = 15;

export type KidsAge = 1 | 3;
export const isKidsAge = (v: unknown): v is KidsAge => v === 1 || v === 3;

/** Не для детей любого возраста: острое, кофе, грибы, копчёное, курдюк, сырая рыба. */
const KIDS_NEVER = new Set(["chili-pepper", "chili-flakes", "curry", "coffee", "mushrooms", "smoked-sausage", "bacon", "fat-tail", "herring"]);
/** Дополнительно не раньше 3 лет: колбасные изделия, соусы, солёное, морепродукты, цельные орехи, сладости. */
const KIDS_FROM_3 = new Set([
  "sausages", "ham", "boiled-sausage", "crab-sticks", "processed-cheese", "mayonnaise", "ketchup", "mustard", "vinegar",
  "soy-sauce", "pickles", "olives", "shrimp", "squid", "walnuts", "chocolate", "cocoa", "condensed-milk", "feta", "parmesan",
  "puff-pastry", "savoiardi", "lamb",
]);
/** Блюда с сырой или слабосолёной рыбой и прочим, что ингредиентами не поймать. */
const KIDS_NEVER_RECIPES = new Set(["salmon-poke", "salmon-rolls", "tiramisu"]);

const isFried = (r: Recipe) => r.ingredients_list.some((i) => !i.is_optional && /фритюр|для жарки/.test(i.amount));

/** Подходит ли блюдо ребёнку указанного возраста (по обязательным ингредиентам). */
export function fitsKids(recipe: Recipe, age: KidsAge): boolean {
  if (KIDS_NEVER_RECIPES.has(recipe.id)) return false;
  const req = recipe.ingredients_list.filter((i) => !i.is_optional).map((i) => i.ingredient_id);
  if (req.some((id) => KIDS_NEVER.has(id))) return false;
  if (age === 1 && (req.some((id) => KIDS_FROM_3.has(id)) || isFried(recipe))) return false;
  // Во фритюре — не для детского меню в любом возрасте.
  if (recipe.ingredients_list.some((i) => !i.is_optional && /фритюр/.test(i.amount))) return false;
  return true;
}

const toMatch = (r: Recipe, selected: ReadonlySet<string>, basicIds: ReadonlySet<string>): RecipeMatch => {
  const s = scoreRecipe(r, selected, basicIds);
  return { ...s, group: s.missing.length === 0 ? "ready" : "almost" };
};

/** Подборка по списку id: % совпадения ↓, затем порядок списка. */
export function rankByList(recipes: readonly Recipe[], ids: readonly string[], selected: ReadonlySet<string>, basicIds: ReadonlySet<string>): RecipeMatch[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const order = (id: string) => ids.indexOf(id);
  return ids
    .map((id) => byId.get(id))
    .filter((r): r is Recipe => !!r)
    .map((r) => toMatch(r, selected, basicIds))
    .sort((a, b) => b.matchPercent - a.matchPercent || order(a.recipe.id) - order(b.recipe.id));
}

/** Подборка по условию: % совпадения ↓, затем время ↑. */
export function rankWhere(recipes: readonly Recipe[], pred: (r: Recipe) => boolean, selected: ReadonlySet<string>, basicIds: ReadonlySet<string>): RecipeMatch[] {
  return recipes.filter(pred).map((r) => toMatch(r, selected, basicIds)).sort(compareMatches);
}

export const basicIdsOf = (ingredients: readonly Ingredient[]) => new Set(ingredients.filter((i) => i.is_basic).map((i) => i.id));
