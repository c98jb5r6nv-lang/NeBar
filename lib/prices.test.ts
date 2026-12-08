import { describe, expect, it } from "vitest";
import recipes from "@/data/recipes.json";
import ingredients from "@/data/ingredients.json";
import type { Recipe } from "./types";
import { PRICES, costLabel, estimateCost, formatTenge, ingredientCost, parseQuantity } from "./prices";

const basics = new Set(ingredients.filter((i) => i.is_basic).map((i) => i.id));
const t = (k: string, v: { sum: string }) => (k === "costFrom" ? `от ${v.sum}` : `≈ ${v.sum}`);

describe("цены", () => {
  it("у каждой цены есть продукт из справочника, дата и источник", () => {
    const ids = new Set(ingredients.map((i) => i.id));
    for (const id of Object.keys(PRICES.items)) expect(ids.has(id), id).toBe(true);
    expect(PRICES.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(PRICES.source).toBeTruthy();
  });
  it("понимает количества", () => {
    expect(parseQuantity("400 г", "beef")).toEqual({ grams: 400 });
    expect(parseQuantity("1,5 кг", "beef")).toEqual({ grams: 1500 });
    expect(parseQuantity("2 ст. л.", "flour")).toEqual({ grams: 30 });
    expect(parseQuantity("3 шт.", "potato")).toEqual({ grams: 450, pcs: 3 });
    expect(parseQuantity("2 желтка + 1 яйцо", "eggs")).toEqual({ pcs: 3 });
    expect(parseQuantity("по вкусу", "cheese")).toBeNull();
  });
  it("считает стоимость продукта", () => {
    expect(ingredientCost("beef", "500 г")).toBeCloseTo(2513);
    expect(ingredientCost("eggs", "10 шт.")).toBeCloseTo(614);
    expect(ingredientCost("milk", "500 мл", 2)).toBeCloseTo(671);
    expect(ingredientCost("garlic", "2 зубчика")).toBeNull();
  });
  it("округляет тенге", () => {
    expect(formatTenge(1234)).toBe("1 250 ₸");
    expect(formatTenge(357)).toBe("360 ₸");
  });
  it("бешбармак посчитан целиком", () => {
    const r = (recipes as Recipe[]).find((x) => x.id === "beshbarmak")!;
    const c = estimateCost(r, basics);
    expect(c.unpriced).toBe(0);
    expect(costLabel(c, t)).toMatch(/^≈ /);
  });
  it("пишет «от», если часть продуктов без цены", () => {
    expect(costLabel({ total: 100, unpriced: 3, priced: 1 }, t)).toBe("от 100 ₸");
    expect(costLabel({ total: 0, unpriced: 3, priced: 0 }, t)).toBeNull();
    expect(costLabel({ total: 100, unpriced: 1, priced: 2 }, t)).toBe("от 100 ₸");
  });
});
