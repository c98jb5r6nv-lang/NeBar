// «Меню на неделю»: 7 ужинов в пределах бюджета и общий список покупок.

import type { Recipe } from "./types";
import { estimateCost, parseQuantity, ingredientCost, type PriceBook, PRICES } from "./prices";

/** Не ужины: завтраки, десерты, салаты, закуски и гарниры. */
const NOT_DINNER = new Set([
  "cheese-omelette", "eggs-bacon-tomato", "syrniki", "oatmeal", "cucumber-tomato-salad", "hot-sandwiches", "avocado-toast-egg",
  "zucchini-fritters", "scrambled-eggs", "spinach-feta-omelette", "french-toast", "thin-pancakes", "kefir-fritters",
  "american-pancakes", "banana-oat-pancakes", "semolina-porridge", "millet-pumpkin-porridge", "cottage-casserole",
  "breakfast-burrito", "yogurt-bowl", "green-beans-eggs", "olivier", "vinaigrette", "greek-salad", "crab-salad",
  "herring-under-fur", "caprese", "coleslaw", "beet-garlic-salad", "tuna-salad", "korean-carrot", "bean-salad",
  "vitamin-salad", "chickpea-salad", "fruit-salad", "mashed-potatoes", "potato-wedges", "garlic-broccoli", "hummus",
  "bruschetta", "guacamole", "cheese-garlic-spread", "deviled-eggs", "stuffed-mushrooms", "grilled-cheese",
  "lavash-crab-roll", "salmon-rolls", "charlotte", "banana-bread", "brownie", "mug-cake", "baked-apples",
  "berry-smoothie", "lazy-vareniki", "hot-cocoa", "oat-cookies", "condensed-milk-cake", "orange-pancakes", "baursak",
  "shelpek", "achichuk", "tashkent-salad", "tzatziki", "tiramisu", "german-potato-salad", "gazpacho", "okroshka",
]);

export const isDinner = (r: Recipe) => !NOT_DINNER.has(r.id);

export interface WeekDish {
  recipe: Recipe;
  /** Стоимость покупок для блюда (без того, что есть в холодильнике). */
  cost: number;
  /** true — у части продуктов нет цены, сумма занижена. */
  partial: boolean;
  /** Цене можно верить для меню: все цены известны или не хватает одной из многих. */
  reliable: boolean;
}

/** Детерминированный генератор случайных чисел (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dishCost(recipe: Recipe, basicIds: ReadonlySet<string>, have: ReadonlySet<string>, book: PriceBook = PRICES): WeekDish {
  const need = new Set(recipe.ingredients_list.filter((i) => !i.is_optional && !basicIds.has(i.ingredient_id) && !have.has(i.ingredient_id)).map((i) => i.ingredient_id));
  const c = estimateCost(recipe, basicIds, { only: need }, book);
  // «Почти известная» цена: не больше одного продукта без цены при трёх и более с ценой.
  const reliable = c.unpriced === 0 || (c.unpriced <= 1 && c.priced >= 3);
  return { recipe, cost: c.total, partial: c.unpriced > 0, reliable };
}

/**
 * Собирает 7 разных ужинов в пределах бюджета. Сначала блюда с полностью известной ценой;
 * если их не хватает, добавляет блюда с частичной ценой (они помечены partial).
 * null — уложиться в бюджет невозможно.
 */
export function planWeek(
  recipes: readonly Recipe[],
  budget: number,
  basicIds: ReadonlySet<string>,
  have: ReadonlySet<string>,
  seed: number,
  days = 7,
): WeekDish[] | null {
  const rand = rng(seed);
  const pool = recipes.filter(isDinner).map((r) => dishCost(r, basicIds, have)).filter((d) => d.reliable);
  const shuffle = <T,>(arr: T[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  const exact = shuffle(pool.filter((d) => !d.partial));
  const partial = shuffle(pool.filter((d) => d.partial && d.cost > 0));
  const picked: WeekDish[] = [];
  let total = 0;
  for (const list of [exact, partial]) {
    for (const d of list) {
      if (picked.length >= days) break;
      const left = days - picked.length - 1;
      // Оставляем запас на оставшиеся дни: самое дешёвое блюдо из пула.
      const cheapest = Math.min(...pool.filter((x) => !picked.includes(x) && x !== d).map((x) => x.cost));
      if (total + d.cost + left * cheapest <= budget) {
        picked.push(d);
        total += d.cost;
      }
    }
  }
  return picked.length === days ? picked : null;
}

/** Заменяет блюдо дня index другим, чтобы общая сумма осталась в бюджете. */
export function swapDay(
  menu: WeekDish[],
  index: number,
  recipes: readonly Recipe[],
  budget: number,
  basicIds: ReadonlySet<string>,
  have: ReadonlySet<string>,
  seed: number,
): WeekDish[] {
  const rand = rng(seed);
  const used = new Set(menu.map((d) => d.recipe.id));
  const rest = menu.reduce((s, d, i) => (i === index ? s : s + d.cost), 0);
  const options = recipes
    .filter((r) => isDinner(r) && !used.has(r.id))
    .map((r) => dishCost(r, basicIds, have))
    .filter((d) => d.reliable && rest + d.cost <= budget)
    .sort((a, b) => Number(a.partial) - Number(b.partial));
  const exact = options.filter((d) => !d.partial);
  const list = exact.length ? exact : options;
  if (!list.length) return menu;
  const next = [...menu];
  next[index] = list[Math.floor(rand() * list.length)];
  return next;
}

export interface WeekNeed {
  id: string;
  /** Суммарно граммов/мл, если удалось посчитать. */
  grams: number | null;
  pcs: number | null;
  cost: number | null;
  recipes: string[];
}

/** Общий список покупок на неделю: что докупить, сколько и почём. */
export function weekShopping(menu: WeekDish[], basicIds: ReadonlySet<string>, have: ReadonlySet<string>): WeekNeed[] {
  const map = new Map<string, WeekNeed>();
  for (const { recipe } of menu) {
    for (const ri of recipe.ingredients_list) {
      if (ri.is_optional || basicIds.has(ri.ingredient_id) || have.has(ri.ingredient_id)) continue;
      const n = map.get(ri.ingredient_id) ?? { id: ri.ingredient_id, grams: 0, pcs: 0, cost: 0, recipes: [] };
      const q = parseQuantity(ri.amount, ri.ingredient_id);
      if (q?.grams != null && n.grams != null) n.grams += q.grams;
      else if (q?.pcs != null && n.pcs != null && q.grams == null) n.pcs += q.pcs;
      else { n.grams = null; n.pcs = null; }
      const c = ingredientCost(ri.ingredient_id, ri.amount);
      n.cost = c == null || n.cost == null ? null : n.cost + c;
      if (!n.recipes.includes(recipe.id)) n.recipes.push(recipe.id);
      map.set(ri.ingredient_id, n);
    }
  }
  return [...map.values()].sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1));
}

/** Номер недели года — чтобы меню по умолчанию менялось раз в неделю. */
export function weekSeed(d = new Date()): number {
  const start = new Date(d.getFullYear(), 0, 1);
  return d.getFullYear() * 100 + Math.floor((d.getTime() - start.getTime()) / (7 * 864e5));
}

/** Блюдо дня: одно и то же весь день, у всех одинаковое. */
export function dishOfDay<T extends { id: string }>(items: readonly T[], d = new Date()): T {
  const key = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const r = rng(key);
  r();
  return items[Math.floor(r() * items.length)];
}
