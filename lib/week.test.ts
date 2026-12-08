import { describe, expect, it } from "vitest";
import recipes from "@/data/recipes.json";
import ingredients from "@/data/ingredients.json";
import type { Ingredient, Recipe } from "./types";
import { recipeDiets } from "./diets";
import { dishOfDay, isDinner, planWeek, swapDay, weekShopping } from "./week";

const rs = recipes as Recipe[];
const byId = new Map((ingredients as Ingredient[]).map((i) => [i.id, i]));
const basics = new Set((ingredients as Ingredient[]).filter((i) => i.is_basic).map((i) => i.id));
const get = (id: string) => rs.find((r) => r.id === id)!;

describe("диеты", () => {
  it("халал исключает свинину и бекон", () => {
    expect(recipeDiets(get("pork-chops"), byId).has("halal")).toBe(false);
    expect(recipeDiets(get("carbonara"), byId).has("halal")).toBe(false);
    expect(recipeDiets(get("plov"), byId).has("halal")).toBe(true);
  });
  it("без мяса и пост", () => {
    expect(recipeDiets(get("plov"), byId).has("veg")).toBe(false);
    expect(recipeDiets(get("syrniki"), byId).has("veg")).toBe(true);
    expect(recipeDiets(get("syrniki"), byId).has("fast")).toBe(false);
    expect(recipeDiets(get("vinaigrette"), byId).has("fast")).toBe(true);
  });
  it("ПП — до 400 ккал", () => {
    for (const r of rs) expect(recipeDiets(r, byId).has("pp")).toBe(r.calories <= 400);
  });
});

describe("меню на неделю", () => {
  it("7 разных ужинов в пределах бюджета", () => {
    const m = planWeek(rs, 15000, basics, new Set(), 42)!;
    expect(m).toHaveLength(7);
    expect(new Set(m.map((d) => d.recipe.id)).size).toBe(7);
    expect(m.every((d) => isDinner(d.recipe))).toBe(true);
    expect(m.reduce((s, d) => s + d.cost, 0)).toBeLessThanOrEqual(15000);
  });
  it("одинаковое при одинаковом seed и null при слишком маленьком бюджете", () => {
    expect(planWeek(rs, 15000, basics, new Set(), 7)!.map((d) => d.recipe.id)).toEqual(planWeek(rs, 15000, basics, new Set(), 7)!.map((d) => d.recipe.id));
    expect(planWeek(rs, 500, basics, new Set(), 1)).toBeNull();
  });
  it("замена дня держит бюджет и не повторяет блюда", () => {
    const m = planWeek(rs, 15000, basics, new Set(), 3)!;
    const n = swapDay(m, 2, rs, 15000, basics, new Set(), 9);
    expect(new Set(n.map((d) => d.recipe.id)).size).toBe(7);
    expect(n.reduce((s, d) => s + d.cost, 0)).toBeLessThanOrEqual(15000);
  });
  it("общий список покупок без базовых и того, что есть", () => {
    const m = planWeek(rs, 15000, basics, new Set(["onion"]), 5)!;
    const list = weekShopping(m, basics, new Set(["onion"]));
    expect(list.some((n) => n.id === "onion" || basics.has(n.id))).toBe(false);
  });
  it("блюдо дня одно на весь день", () => {
    const d = new Date(2026, 11, 8, 9);
    expect(dishOfDay(rs, d).id).toBe(dishOfDay(rs, new Date(2026, 11, 8, 23)).id);
  });
});

import textsKk from "@/data/i18n/recipe-texts.kk.json";
import textsEn from "@/data/i18n/recipe-texts.en.json";
describe.each([["kk", textsKk], ["en", textsEn]])("тексты рецептов: %s", (_l, texts) => {
  it("есть для всех рецептов, шагов столько же, числа сохранены", () => {
    const kk = texts as Record<string, { description: string; steps: string[] }>;
    for (const r of rs) {
      expect(kk[r.id]?.description, r.id).toBeTruthy();
      expect(kk[r.id].steps.length, r.id).toBe(r.steps.length);
      r.steps.forEach((s, i) => {
        const nums = (x: string) => (x.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", ".")).sort().join(",");
        expect(nums(kk[r.id].steps[i]), `${r.id}#${i}`).toBe(nums(s));
      });
    }
  });
});
