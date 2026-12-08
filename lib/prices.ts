// Примерная стоимость блюда в тенге. Цены — средние розничные по Казахстану
// из data/prices.json (источник и дата там же). Без названий магазинов.

import pricesData from "@/data/prices.json";
import type { Recipe } from "./types";

export interface Price {
  price: number;
  per: "kg" | "l" | "pcs";
  label: string;
}

export interface PriceBook {
  date: string;
  source: string;
  url: string;
  items: Record<string, Price>;
  pieceGrams: Record<string, number>;
}

export const PRICES = pricesData as PriceBook;

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const NUM = /(\d+(?:[.,]\d+)?|[½¼¾⅓⅔])/;

const toNum = (s: string) => FRACTIONS[s] ?? parseFloat(s.replace(",", "."));

/**
 * Переводит строку количества в граммы/миллилитры или штуки.
 * «Для подачи», «для смазывания» считаем небольшой порцией (20 г).
 * null — понять количество нельзя («по вкусу»).
 */
export function parseQuantity(amount: string, ingredientId: string, book: PriceBook = PRICES): { grams?: number; pcs?: number } | null {
  const a = amount.toLowerCase().replace(/ё/g, "е");
  const m = a.match(NUM);
  if (!m) return /^(для|на)\s/.test(a) ? { grams: 20 } : null;
  const n = toNum(m[1]);
  const rest = a.slice((m.index ?? 0) + m[1].length).trim();

  if (/^кг/.test(rest)) return { grams: n * 1000 };
  if (/^мл/.test(rest)) return { grams: n };
  if (/^л(?![а-я])/.test(rest)) return { grams: n * 1000 };
  if (/^г(?![а-я])/.test(rest)) return { grams: n };
  if (/^ст\.?\s*л/.test(rest)) return { grams: n * 15 };
  if (/^ч\.?\s*л/.test(rest)) return { grams: n * 5 };
  // Штуки, ломтики, «2 желтка + 1 яйцо» — складываем все числа.
  const all = [...a.matchAll(new RegExp(NUM, "g"))].map((x) => toNum(x[1]));
  const pcs = /^(шт|ломт|желт|яй|кочан|голов)/.test(rest) ? all.reduce((s, x) => s + x, 0) : null;
  if (pcs == null) return null;
  const g = book.pieceGrams[ingredientId];
  return g ? { grams: pcs * g, pcs } : { pcs };
}

/** Цена одного ингредиента рецепта в тенге или null, если цены нет / количество непонятно. */
export function ingredientCost(ingredientId: string, amount: string, factor = 1, book: PriceBook = PRICES): number | null {
  const p = book.items[ingredientId];
  if (!p) return null;
  const q = parseQuantity(amount, ingredientId, book);
  if (!q) return null;
  if (p.per === "pcs") return q.pcs != null ? p.price * q.pcs * factor : null;
  if (q.grams == null) return null;
  return (p.price * q.grams * factor) / 1000;
}

export interface CostEstimate {
  /** Сумма по продуктам, у которых есть цена. */
  total: number;
  /** Сколько продуктов не вошло в сумму (нет цены): тогда показываем «от …». */
  unpriced: number;
  /** Сколько продуктов посчитано. */
  priced: number;
}

/**
 * Стоимость набора ингредиентов рецепта. Базовые продукты (соль, вода, масло…) и
 * необязательные не считаем: они «есть дома» или по желанию.
 */
export function estimateCost(
  recipe: Recipe,
  basicIds: ReadonlySet<string>,
  opts: { only?: ReadonlySet<string>; factor?: number } = {},
  book: PriceBook = PRICES,
): CostEstimate {
  const factor = opts.factor ?? 1;
  let total = 0;
  let unpriced = 0;
  let priced = 0;
  for (const ri of recipe.ingredients_list) {
    if (ri.is_optional || basicIds.has(ri.ingredient_id)) continue;
    if (opts.only && !opts.only.has(ri.ingredient_id)) continue;
    const c = ingredientCost(ri.ingredient_id, ri.amount, factor, book);
    if (c == null) unpriced += 1;
    else {
      total += c;
      priced += 1;
    }
  }
  return { total, unpriced, priced };
}

/** «1 250 ₸»: округляем до 10 ₸ (до 50 ₸ для сумм больше 1000). */
export function formatTenge(x: number): string {
  const step = x >= 1000 ? 50 : 10;
  const r = Math.max(step, Math.round(x / step) * step);
  return `${r.toLocaleString("ru-RU").replace(/ | /g, " ")} ₸`;
}

/** «2 декабря 2026» на нужном языке. */
export function formatPriceDate(date: string, locale: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
}

/** Цена за единицу для списка покупок: «213 ₸/кг». */
export function unitPrice(id: string, units: { kg: string; l: string; pcs: string }, book: PriceBook = PRICES): string | null {
  const p = book.items[id];
  if (!p) return null;
  if (p.per === "pcs" && id === "eggs") return `${Math.round(p.price * 10)} ₸/10 ${units.pcs}`;
  return `${Math.round(p.price).toLocaleString("ru-RU").replace(/ | /g, " ")} ₸/${units[p.per]}`;
}

const basicsCache = new WeakMap<object, Set<string>>();
/** Множество базовых продуктов по справочнику (кэшируется на сам Map). */
export function basicsOf(byId: Map<string, { is_basic: boolean }>): Set<string> {
  let set = basicsCache.get(byId);
  if (!set) {
    set = new Set([...byId].filter(([, i]) => i.is_basic).map(([id]) => id));
    basicsCache.set(byId, set);
  }
  return set;
}

/** Текст цены: «≈ 1 250 ₸», если посчитаны все продукты, иначе «от 600 ₸»; null — цен нет совсем. */
export function costLabel(c: CostEstimate, t: (k: "costApprox" | "costFrom", v: { sum: string }) => string): string | null {
  if (c.total <= 0) return null;
  if (c.unpriced === 0) return t("costApprox", { sum: formatTenge(c.total) });
  return t("costFrom", { sum: formatTenge(c.total) });
}

export interface BudgetPick<M> {
  item: M;
  /** Сколько придётся потратить (только на то, чего нет в холодильнике). */
  cost: number;
}

/**
 * Блюда в пределах бюджета. fits — все нужные покупки имеют цену и сумма ≤ бюджета.
 * maybe — известная часть ≤ бюджета, но у части продуктов цены нет: показываем отдельно, с «от».
 * Продукты, которые уже есть в холодильнике, считаются бесплатными.
 */
export function pickByBudget<M extends { recipe: Recipe }>(
  items: readonly M[],
  budget: number,
  basicIds: ReadonlySet<string>,
  have: ReadonlySet<string>,
  book: PriceBook = PRICES,
): { fits: BudgetPick<M>[]; maybe: BudgetPick<M>[] } {
  const fits: BudgetPick<M>[] = [];
  const maybe: BudgetPick<M>[] = [];
  for (const item of items) {
    const need = new Set(
      item.recipe.ingredients_list
        .filter((ri) => !ri.is_optional && !basicIds.has(ri.ingredient_id) && !have.has(ri.ingredient_id))
        .map((ri) => ri.ingredient_id),
    );
    const c = estimateCost(item.recipe, basicIds, { only: need }, book);
    if (c.total > budget) continue;
    if (c.unpriced === 0) fits.push({ item, cost: c.total });
    else if (c.priced >= c.unpriced) maybe.push({ item, cost: c.total });
  }
  const byCost = (a: BudgetPick<M>, b: BudgetPick<M>) => a.cost - b.cost || a.item.recipe.title.localeCompare(b.item.recipe.title, "ru");
  return { fits: fits.sort(byCost), maybe: maybe.sort(byCost) };
}
