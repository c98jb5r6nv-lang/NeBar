import { describe, expect, it } from "vitest";
import ingredients from "@/data/ingredients.json";
import recipesJson from "@/data/recipes.json";
import { CATEGORIES, CUISINES, type Ingredient, type Recipe } from "./types";
import { matchRecipes, parseStepTimer, rankCuisine, scoreRecipe, searchIngredients } from "./matcher";
import { PRESETS } from "./presets";

const ING = ingredients as Ingredient[];
const RECIPES = recipesJson as Recipe[];

const ing = (id: string, is_basic = false): Ingredient => ({
  id, name: id, category: is_basic ? "Базовые/Специи" : "Овощи", icon: "•", is_basic,
});
const recipe = (id: string, time: number, items: [string, boolean?][]): Recipe => ({
  id, title: id, description: "", prep_time_minutes: time, difficulty: "Легко",
  calories: 100, servings: 1, steps: [],
  ingredients_list: items.map(([ingredient_id, is_optional = false]) => ({ ingredient_id, amount: "1", is_optional })),
});

const MINI_ING = [ing("salt", true), ing("oil", true), ing("egg"), ing("milk"), ing("cheese"), ing("ham"), ing("bread"), ing("greens")];

describe("scoreRecipe", () => {
  it("не учитывает базовые и опциональные продукты в проценте", () => {
    const r = recipe("omelette", 10, [["egg"], ["milk"], ["salt"], ["greens", true]]);
    const s = scoreRecipe(r, new Set(["egg"]), new Set(["salt", "oil"]));
    expect(s.totalRequired).toBe(2);
    expect(s.matchedRequired).toBe(1);
    expect(s.matchPercent).toBe(50);
    expect(s.missing).toEqual(["milk"]);
    expect(s.ingredients.find((i) => i.ingredient_id === "salt")?.have).toBe(true);
    expect(s.ingredients.find((i) => i.ingredient_id === "greens")?.have).toBe(false);
  });
});

describe("matchRecipes", () => {
  const recipes = [
    recipe("omelette", 10, [["egg"], ["milk"], ["salt"]]),
    recipe("fast-omelette", 5, [["egg"], ["salt"]]),
    recipe("sandwich", 12, [["bread"], ["ham"], ["cheese"]]),
    recipe("big", 60, [["egg"], ["milk"], ["cheese"], ["ham"], ["bread"]]),
  ];

  it("делит на группы: 100% и «не хватает 1–2»", () => {
    const res = matchRecipes(recipes, MINI_ING, ["egg", "milk"]);
    expect(res.ready.map((m) => m.recipe.id)).toEqual(["fast-omelette", "omelette"]);
    // big: не хватает 3 → не показываем; sandwich: 0 совпадений → не показываем
    expect(res.almost).toEqual([]);
  });

  it("показывает недостающие продукты", () => {
    const res = matchRecipes(recipes, MINI_ING, ["bread", "ham"]);
    expect(res.ready).toEqual([]);
    expect(res.almost).toHaveLength(1);
    expect(res.almost[0].recipe.id).toBe("sandwich");
    expect(res.almost[0].missing).toEqual(["cheese"]);
    expect(res.almost[0].matchPercent).toBe(67);
  });

  it("сортирует по % совпадения ↓, затем по времени ↑", () => {
    const rs = [
      recipe("a-60pct-slow", 40, [["egg"], ["milk"], ["cheese"], ["x"], ["y"]]),
      recipe("b-50pct", 5, [["egg"], ["x"]]),
      recipe("c-60pct-fast", 20, [["egg"], ["milk"], ["cheese"], ["x"], ["y"]]),
      recipe("d-67pct", 30, [["egg"], ["milk"], ["x"]]),
    ];
    const res = matchRecipes(rs, MINI_ING, ["egg", "milk", "cheese"]);
    expect(res.almost.map((m) => m.recipe.id)).toEqual(["d-67pct", "c-60pct-fast", "a-60pct-slow", "b-50pct"]);
  });

  it("пустой холодильник ничего не предлагает", () => {
    const res = matchRecipes(recipes, MINI_ING, []);
    expect(res.ready).toEqual([]);
    expect(res.almost).toEqual([]);
  });

  it("фильтры: время и только 100%", () => {
    const res = matchRecipes(recipes, MINI_ING, ["egg", "milk", "bread", "ham"], { maxTimeMinutes: 10 });
    expect(res.ready.map((m) => m.recipe.id)).toEqual(["fast-omelette", "omelette"]);
    expect(res.almost).toEqual([]); // sandwich 12 мин отфильтрован
    const full = matchRecipes(recipes, MINI_ING, ["egg", "bread", "ham"], { onlyFullMatch: true });
    expect(full.ready.map((m) => m.recipe.id)).toEqual(["fast-omelette"]);
    expect(full.almost).toEqual([]);
  });
});

describe("rankCuisine", () => {
  it("показывает все блюда кухни, даже без продуктов, и сортирует по совпадению", () => {
    const all = rankCuisine(RECIPES, ING, [], "kz");
    expect(all.length).toBeGreaterThanOrEqual(7);
    expect(all.every((m) => m.recipe.cuisines?.includes("kz"))).toBe(true);
    expect(all[0].recipe.id).toBe("beshbarmak"); // без продуктов первыми идут визитные карточки
    expect(rankCuisine(RECIPES, ING, [], "uz")[0].recipe.id).toBe("plov");
    const withMeat = rankCuisine(RECIPES, ING, ["beef", "flour", "eggs", "onion"], "kz");
    expect(withMeat[0].recipe.id).toBe("beshbarmak");
    expect(withMeat[0].matchPercent).toBe(100);
  });

  it("в списках топ-блюд только существующие рецепты нужной кухни", () => {
    for (const c of CUISINES) for (const id of c.top) {
      const r = RECIPES.find((x) => x.id === id);
      expect(r?.cuisines, `${c.id}: ${id}`).toContain(c.id);
    }
  });

  it("в каждой подборке есть блюда, и топ-блюда на месте", () => {
    const ids = (c: "kz" | "uz" | "kg" | "eu") => rankCuisine(RECIPES, ING, [], c).map((m) => m.recipe.id);
    expect(ids("kz")).toEqual(expect.arrayContaining(["beshbarmak", "kuyrdak", "baursak", "manty"]));
    expect(ids("uz")).toEqual(expect.arrayContaining(["plov", "lagman", "samsa", "manty"]));
    expect(ids("kg")).toEqual(expect.arrayContaining(["beshbarmak", "ashlyamfu", "lagman", "oromo"]));
    expect(ids("eu").length).toBeGreaterThanOrEqual(15);
  });
});

describe("parseStepTimer", () => {
  it.each([
    ["Варите 8 минут до готовности", 480],
    ["Обжаривайте 3–4 минуты", 240],
    ["Подержите ещё 1 минуту", 60],
    ["Запекайте 7 мин. при 200 °C", 420],
    ["Томите 1,5 часа", 5400],
    ["Взбейте 30 секунд", 30],
    ["Уберите в холодильник минимум на 6 часов", 21600],
    ["Нарежьте 2 помидора", null],
    ["Готовьте при 200 °C", null],
    ["Добавьте 2 ч. л. сахара", null],
  ])("%s → %s", (text, expected) => {
    expect(parseStepTimer(text)).toBe(expected);
  });
});

describe("searchIngredients", () => {
  it("ищет без учёта регистра и буквы ё", () => {
    const r = searchIngredients(ING, "чеснок");
    expect(r.map((i) => i.id)).toEqual(["garlic"]);
    expect(searchIngredients(ING, "ЧЁРН").map((i) => i.id)).toEqual(["black-pepper"]);
  });
});

describe("seed data", () => {
  const ids = new Set(ING.map((i) => i.id));

  it("120+ ингредиентов и 120+ рецептов, базовые продукты выделены", () => {
    expect(ING.length).toBeGreaterThanOrEqual(120);
    expect(RECIPES.length).toBeGreaterThanOrEqual(120);
    const basics = ING.filter((i) => i.is_basic).map((i) => i.id);
    expect(basics).toEqual(expect.arrayContaining(["salt", "black-pepper", "water", "vegetable-oil"]));
  });

  it("ссылочная целостность и валидные категории", () => {
    expect(ids.size).toBe(ING.length);
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
    for (const i of ING) expect(CATEGORIES).toContain(i.category);
    for (const r of RECIPES) {
      expect(r.steps.length).toBeGreaterThan(0);
      for (const ri of r.ingredients_list) expect(ids.has(ri.ingredient_id), `${r.id}: ${ri.ingredient_id}`).toBe(true);
    }
    for (const p of PRESETS) for (const id of p.ingredient_ids) expect(ids.has(id)).toBe(true);
  });

  it("каждый ингредиент используется хотя бы в одном рецепте, у каждого шага есть текст", () => {
    const used = new Set(RECIPES.flatMap((r) => r.ingredients_list.map((x) => x.ingredient_id)));
    expect(ING.filter((i) => !used.has(i.id)).map((i) => i.id)).toEqual([]);
    for (const r of RECIPES) {
      expect(r.prep_time_minutes).toBeGreaterThan(0);
      for (const st of r.steps) expect(st.length).toBeGreaterThan(5);
    }
  });

  it("у каждого фото есть рецепт и файл", async () => {
    const fs = await import("node:fs");
    const photos = (await import("@/data/photos.json")).default as string[];
    for (const id of photos) {
      expect(RECIPES.some((r) => r.id === id), id).toBe(true);
      expect(fs.existsSync(`public/photos/${id}.webp`), id).toBe(true);
    }
  });

  it("«Набор студента» сразу даёт макароны с сосисками и сыром", () => {
    const student = PRESETS.find((p) => p.id === "student")!;
    const res = matchRecipes(RECIPES, ING, student.ingredient_ids);
    expect(res.ready.map((m) => m.recipe.id)).toContain("pasta-sausages-cheese");
    expect(res.almost.length).toBeGreaterThan(0);
  });
});
