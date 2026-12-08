// КБЖУ блюда, посчитанное по составу: граммы каждого обязательного ингредиента ×
// справочная пищевая ценность на 100 г (data/nutrition.json). Это оценка: точные
// цифры зависят от жирности мяса, размера овощей и сколько масла впиталось.

import nutritionData from "@/data/nutrition.json";
import type { Recipe } from "./types";

type Row = [kcal: number, p: number, f: number, c: number];

interface NutritionBook {
  per100: Record<string, Row>;
  pieceGrams: Record<string, number>;
  unitGrams: Record<string, number>;
  canGrams: Record<string, number>;
  cannedDrained: Record<string, number>;
  /** Доля съедобной части (кости) для продуктов, которые обычно покупают на кости. */
  edible: Record<string, number>;
}

export const NUTRITION = nutritionData as unknown as NutritionBook;

export interface Macros {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const NUM = /(\d+(?:[.,]\d+)?|[½¼¾⅓⅔])/;
const toNum = (s: string) => FRACTIONS[s] ?? parseFloat(s.replace(",", "."));

/** Масло «для жарки» — сколько впитывается в блюдо целиком (г). */
const FRY_OIL = 20;
/** Из фритюра в изделие уходит примерно столько масла. */
const DEEP_FRY_SHARE = 0.12;

/** Граммы ингредиента в рецепте (на весь рецепт) или 0, если количество условное («по вкусу»). */
export function gramsOf(amount: string, id: string, book: NutritionBook = NUTRITION): number {
  const a = amount.toLowerCase().replace(/ё/g, "е");
  const m = a.match(NUM);
  let extra = 0;
  if (/для жарки|для обвалки|для панировки/.test(a)) extra = /жарки/.test(a) ? FRY_OIL : 15;
  if (!m) {
    if (extra) return extra;
    if (/^для\s/.test(a)) return 10;
    for (const [u, g] of Object.entries(book.unitGrams)) if (a.startsWith(u) || a.includes(` ${u}`)) return g;
    if (/пара (веточек|перьев|долек)/.test(a)) return 2 * (book.pieceGrams[id] ?? 3);
    if (/несколько листьев/.test(a)) return 15;
    return 0;
  }
  const n = toNum(m[1]);
  const rest = a.slice((m.index ?? 0) + m[1].length).trim();
  // Масло во фритюре или «200 мл для жарки отбивных» впитывается лишь частично.
  const frying = /фритюр/.test(rest) || (/oil/.test(id) && /^мл/.test(rest) && n >= 100) ? DEEP_FRY_SHARE : 1;
  let g: number | null = null;
  if (/^кг/.test(rest)) g = n * 1000;
  else if (/^мл/.test(rest)) g = n * frying;
  else if (/^л(?![а-я])/.test(rest)) g = n * 1000;
  else if (/^г(?![а-я])/.test(rest)) g = n;
  else if (/^ст\.?\s*л/.test(rest)) g = n * 15;
  else if (/^ч\.?\s*л/.test(rest)) g = n * 5;
  else if (/^банк/.test(rest)) g = n * (book.canGrams[id] ?? 400) * (book.cannedDrained[id] ?? 1);
  else if (/^(шт|ломт|желт|яй|кочан|голов|крупн)/.test(rest)) {
    const all = [...a.matchAll(new RegExp(NUM, "g"))].map((x) => toNum(x[1]));
    const pcs = /\(\d+ г\)/.test(a) ? n : all.reduce((s, x) => s + x, 0);
    const grams = a.match(/\((\d+) г\)/);
    g = grams ? +grams[1] : pcs * (book.pieceGrams[id] ?? 100);
    if (/желт/.test(rest)) g = n * 18 + (all.length > 1 ? all[1] * 55 : 0);
  } else if (/^лист/.test(rest) && book.pieceGrams[id]) {
    g = n * book.pieceGrams[id];
  } else {
    for (const [u, ug] of Object.entries(book.unitGrams)) if (rest.startsWith(u)) { g = n * ug; break; }
  }
  if (g != null && !/^(шт|крупн)/.test(rest)) g *= /на кости/.test(a) ? 0.65 : (book.edible[id] ?? 1);
  return (g ?? 0) + extra;
}

/** КБЖУ одной порции (обязательные ингредиенты; вода, соль и специи почти не влияют). */
export function recipeMacros(recipe: Recipe, book: NutritionBook = NUTRITION): Macros {
  let kcal = 0, protein = 0, fat = 0, carbs = 0;
  for (const ri of recipe.ingredients_list) {
    if (ri.is_optional) continue;
    const row = book.per100[ri.ingredient_id];
    if (!row) continue;
    const g = gramsOf(ri.amount, ri.ingredient_id, book);
    kcal += (row[0] * g) / 100;
    protein += (row[1] * g) / 100;
    fat += (row[2] * g) / 100;
    carbs += (row[3] * g) / 100;
  }
  const s = recipe.servings || 1;
  return { kcal: Math.round(kcal / s), protein: Math.round(protein / s), fat: Math.round(fat / s), carbs: Math.round(carbs / s) };
}
