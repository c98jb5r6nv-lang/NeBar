import { describe, expect, it } from "vitest";
import recipesData from "@/data/recipes.json";
import ingredientsData from "@/data/ingredients.json";
import textsKk from "@/data/i18n/recipe-texts.kk.json";
import textsEn from "@/data/i18n/recipe-texts.en.json";
import titlesKk from "@/data/i18n/recipes.kk.json";
import titlesEn from "@/data/i18n/recipes.en.json";
import type { Ingredient, Recipe } from "./types";
import { recipeMacros, gramsOf } from "./nutrition";
import { HOLIDAYS, fitsKids, rankByList, rankWhere, basicIdsOf } from "./collections";
import { addToLog, dailyTarget, DEFAULT_PROFILE, forToday, sumLog } from "./kbju";

const recipes = recipesData as Recipe[];
const ingredients = ingredientsData as Ingredient[];
const byId = new Map(recipes.map((r) => [r.id, r]));
const basics = basicIdsOf(ingredients);

describe("КБЖУ по составу", () => {
  it("в data/recipes.json записаны актуальные КБЖУ (npm run nutrition)", () => {
    for (const r of recipes) {
      const m = recipeMacros(r);
      expect([r.calories, r.protein, r.fat, r.carbs], r.id).toEqual([m.kcal, m.protein, m.fat, m.carbs]);
    }
  });
  it("калорийность сходится с БЖУ (4/9/4) и правдоподобна", () => {
    for (const r of recipes) {
      const fromMacros = 4 * r.protein! + 9 * r.fat! + 4 * r.carbs!;
      expect(Math.abs(fromMacros - r.calories), r.id).toBeLessThan(Math.max(25, r.calories * 0.2));
      expect(r.calories, r.id).toBeGreaterThan(20);
      expect(r.calories, r.id).toBeLessThan(1300);
    }
  });
  it("разбирает количества", () => {
    expect(gramsOf("2 шт.", "eggs")).toBe(110);
    expect(gramsOf("3 ст. л.", "flour")).toBe(45);
    expect(gramsOf("по вкусу", "salt")).toBe(0);
    expect(gramsOf("500 мл для фритюра", "vegetable-oil")).toBeCloseTo(60);
    expect(gramsOf("1 кг (на кости)", "lamb")).toBe(650);
    expect(gramsOf("1 банка", "canned-beans")).toBe(240);
  });
});

describe("подборки", () => {
  it("все блюда праздников есть в базе, без свинины на мусульманских праздниках", () => {
    for (const h of HOLIDAYS) {
      for (const id of h.ids) expect(byId.has(id), `${h.id}:${id}`).toBe(true);
      if (h.id !== "newyear") {
        for (const id of h.ids) {
          const req = byId.get(id)!.ingredients_list.filter((i) => !i.is_optional).map((i) => i.ingredient_id);
          expect(req.some((x) => ["pork", "bacon", "ham"].includes(x)), `${h.id}:${id}`).toBe(false);
        }
      }
    }
    expect(rankByList(recipes, HOLIDAYS[0].ids, new Set(), basics)[0].recipe.id).toBe("nauryz-kozhe");
  });
  it("за 15 минут — только быстрые блюда", () => {
    const quick = rankWhere(recipes, (r) => r.prep_time_minutes <= 15, new Set(), basics);
    expect(quick.length).toBeGreaterThan(20);
    expect(quick.every((m) => m.recipe.prep_time_minutes <= 15)).toBe(true);
  });
  it("детское меню: с 1 года строже, чем с 3 лет", () => {
    const one = recipes.filter((r) => fitsKids(r, 1));
    const three = recipes.filter((r) => fitsKids(r, 3));
    expect(one.length).toBeGreaterThan(20);
    expect(three.length).toBeGreaterThan(one.length);
    expect(one.every((r) => three.includes(r))).toBe(true);
    expect(fitsKids(byId.get("oatmeal")!, 1)).toBe(true);
    expect(fitsKids(byId.get("fried-potatoes-mushrooms")!, 3)).toBe(false);
    expect(fitsKids(byId.get("pasta-sausages-cheese")!, 1)).toBe(false);
    expect(fitsKids(byId.get("pasta-sausages-cheese")!, 3)).toBe(true);
    expect(fitsKids(byId.get("salmon-poke")!, 3)).toBe(false);
  });
});

describe("дневник КБЖУ", () => {
  it("норма по Миффлину — Сан Жеору", () => {
    const keep = dailyTarget({ ...DEFAULT_PROFILE, sex: "m", age: 30, height: 180, weight: 80, activity: 1.2, goal: "keep" });
    // BMR = 800 + 1125 - 150 + 5 = 1780; ×1.2 = 2136 → 2140
    expect(keep.kcal).toBe(2140);
    const lose = dailyTarget({ ...DEFAULT_PROFILE, sex: "m", age: 30, height: 180, weight: 80, activity: 1.2, goal: "lose" });
    expect(lose.kcal).toBeLessThan(keep.kcal);
    expect(lose.protein).toBe(128);
    expect(Math.abs(4 * keep.protein + 9 * keep.fat + 4 * keep.carbs - keep.kcal)).toBeLessThan(10);
  });
  it("складывает съеденное и обнуляется на следующий день", () => {
    let log = addToLog({ date: "", items: [] }, "oatmeal", 1, "2026-12-08");
    log = addToLog(log, "oatmeal", 2, "2026-12-08");
    const oat = byId.get("oatmeal")!;
    expect(sumLog(log, byId).kcal).toBe(oat.calories * 3);
    expect(forToday(log, "2026-12-09").items).toEqual([]);
  });
});

describe("новые блюда переведены", () => {
  it("у всех рецептов есть казахские и английские тексты", () => {
    for (const r of recipes) {
      for (const [name, d] of [["kk", textsKk], ["en", textsEn]] as const) {
        const tr = (d as Record<string, { steps: string[] }>)[r.id];
        expect(tr?.steps.length, `${name}:${r.id}`).toBe(r.steps.length);
      }
      expect((titlesKk as Record<string, string>)[r.id], r.id).toBeTruthy();
      expect((titlesEn as Record<string, string>)[r.id], r.id).toBeTruthy();
    }
  });
});

import { videoQuery, videoUrl } from "./video";
describe("ссылки на видео", () => {
  it("казахские блюда ищем на казахском при любом языке, остальные — на языке интерфейса", () => {
    const besh = byId.get("beshbarmak")!;
    expect(videoQuery(besh, "ru")).toBe("Бешбармақ рецепті");
    expect(videoQuery(besh, "en")).toBe("Бешбармақ рецепті");
    const carb = byId.get("carbonara")!;
    expect(videoQuery(carb, "ru")).toBe("Паста карбонара рецепт");
    expect(videoQuery(carb, "en")).toMatch(/recipe$/);
    expect(videoQuery(carb, "kk")).toBe("Паста карбонара рецепт");
    expect(videoQuery(byId.get("tashkent-salad")!, "ru")).not.toMatch(/[«»]/);
    expect(videoUrl("youtube", carb, "ru")).toBe("https://www.youtube.com/results?search_query=" + encodeURIComponent("Паста карбонара рецепт"));
    expect(videoUrl("tiktok", carb, "ru")).toContain("tiktok.com/search?q=");
    expect(videoUrl("instagram", besh, "ru")).toBe(`https://www.instagram.com/explore/tags/${encodeURIComponent("бешбармақ")}/`);
  });
});

import { cookedOrder, pickLucky, prioritizeUrgent, urgentUsed } from "./personal";
import { scoreRecipe } from "./matcher";
describe("скоро испортится и мне повезёт", () => {
  const m = (id: string) => ({ ...scoreRecipe(byId.get(id)!, new Set(), basics), group: "almost" as const });
  it("блюда со срочными продуктами идут первыми, порядок остальных сохраняется", () => {
    const list = [m("cheese-omelette"), m("oatmeal"), m("carbonara"), m("syrniki")];
    const urgent = new Set(["milk"]);
    expect(urgentUsed(byId.get("oatmeal")!, urgent)).toEqual(["milk"]);
    const ids = prioritizeUrgent(list, urgent).map((x) => x.recipe.id);
    expect(ids).toEqual(["cheese-omelette", "oatmeal", "carbonara", "syrniki"].sort((a, b) => urgentUsed(byId.get(b)!, urgent).length - urgentUsed(byId.get(a)!, urgent).length));
    expect(prioritizeUrgent(list, new Set()).map((x) => x.recipe.id)).toEqual(list.map((x) => x.recipe.id));
  });
  it("мне повезёт: сначала из готового, срочные в приоритете, не повторяет текущее", () => {
    const ready = [m("oatmeal"), m("carbonara")];
    expect(pickLucky(ready, [], [], new Set(["milk"]), () => 0.99)!.recipe.id).toBe("oatmeal");
    expect(pickLucky(ready, [], [], new Set(), () => 0, "oatmeal")!.recipe.id).toBe("carbonara");
    expect(pickLucky([], [], [m("plov")], new Set(), () => 0)!.recipe.id).toBe("plov");
    expect(pickLucky([], [], [], new Set())).toBeNull();
  });
  it("мои блюда: последние приготовленные сверху", () => {
    expect(cookedOrder({ a: [1, 5], b: [9], c: [] })).toEqual(["b", "a"]);
  });
});

import { LEFTOVERS, SUBSTITUTES, isFreezable, mergeHave, substitutesFor } from "./kitchen";
describe("кухня: замены, остатки, морозилка", () => {
  const ingIds = new Set(ingredients.map((i) => i.id));
  it("замены ссылаются на существующие продукты и не на себя", () => {
    for (const [id, subs] of Object.entries(SUBSTITUTES)) {
      expect(ingIds.has(id), id).toBe(true);
      for (const s of subs) {
        expect(ingIds.has(s), `${id}→${s}`).toBe(true);
        expect(s).not.toBe(id);
      }
    }
    expect(substitutesFor("sour-cream", new Set(["mayonnaise"]))[0]).toEqual({ id: "mayonnaise", have: true });
  });
  it("остатки ведут на существующие блюда", () => {
    for (const l of LEFTOVERS) for (const id of l.ids) expect(byId.has(id), `${l.id}:${id}`).toBe(true);
  });
  it("морозилка: мясо и рыба можно, молоко нельзя; считается вместе с холодильником", () => {
    const g = (id: string) => ingredients.find((i) => i.id === id)!;
    expect(isFreezable(g("beef"))).toBe(true);
    expect(isFreezable(g("salmon"))).toBe(true);
    expect(isFreezable(g("milk"))).toBe(false);
    expect(mergeHave(["eggs", "milk"], ["beef", "eggs"])).toEqual(["eggs", "milk", "beef"]);
  });
});
