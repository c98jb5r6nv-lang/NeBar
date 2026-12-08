// Фильтры по диетам. Считаются по обязательным ингредиентам рецепта,
// поэтому новые рецепты размечаются сами. Необязательный продукт можно не класть.

import type { Ingredient, Recipe } from "./types";

export const DIETS = ["halal", "veg", "kids", "pp", "fast"] as const;
export type Diet = (typeof DIETS)[number];
export const isDiet = (v: unknown): v is Diet => typeof v === "string" && (DIETS as readonly string[]).includes(v);

/** Свинина и продукты из неё. Колбасы и сосиски бывают халал — их не исключаем. */
const PORK = new Set(["pork", "bacon", "ham"]);
const SPICY = new Set(["chili-pepper", "chili-flakes", "curry", "coffee"]);
/** Животные продукты вне категорий мяса, рыбы и молочки. */
const ANIMAL_EXTRA = new Set(["mayonnaise", "condensed-milk", "savoiardi", "puff-pastry", "egg-noodles", "lasagna-sheets", "chocolate"]);

/** ПП: не больше стольких ккал на порцию. */
export const PP_MAX_KCAL = 400;

export function recipeDiets(recipe: Recipe, byId: Map<string, Ingredient>): Set<Diet> {
  const req = recipe.ingredients_list.filter((i) => !i.is_optional).map((i) => i.ingredient_id);
  const cat = (id: string) => byId.get(id)?.category;
  const meatOrFish = req.some((id) => cat(id) === "Мясо/Птица" || cat(id) === "Рыба/Морепродукты");
  const dairyOrEggs = req.some((id) => cat(id) === "Молочка");
  const out = new Set<Diet>();
  if (!req.some((id) => PORK.has(id))) out.add("halal");
  if (!meatOrFish) out.add("veg");
  if (!req.some((id) => SPICY.has(id))) out.add("kids");
  if (recipe.calories <= PP_MAX_KCAL) out.add("pp");
  if (!meatOrFish && !dairyOrEggs && !req.some((id) => ANIMAL_EXTRA.has(id))) out.add("fast");
  return out;
}

export function filterByDiets<M extends { recipe: Recipe }>(items: readonly M[], diets: readonly Diet[], byId: Map<string, Ingredient>): M[] {
  if (diets.length === 0) return [...items];
  return items.filter((m) => {
    const d = recipeDiets(m.recipe, byId);
    return diets.every((x) => d.has(x));
  });
}
