import { describe, expect, it } from "vitest";
import ingredients from "@/data/ingredients.json";
import recipes from "@/data/recipes.json";
import ingKk from "@/data/i18n/ingredients.kk.json";
import ingEn from "@/data/i18n/ingredients.en.json";
import recKk from "@/data/i18n/recipes.kk.json";
import recEn from "@/data/i18n/recipes.en.json";
import type { Ingredient } from "./types";
import { formatQty, scaleAmount } from "./amount";
import { parseSpokenIngredients } from "./voice";
import { addToShopping, shoppingText, whatsappUrl } from "./shopping";
import { DICTS, localizeAmount } from "./i18n";

const ings = ingredients as Ingredient[];

describe("scaleAmount", () => {
  it("умножает граммы и штуки", () => {
    expect(scaleAmount("400 г", 2)).toBe("800 г");
    expect(scaleAmount("3 шт.", 2)).toBe("6 шт.");
    expect(scaleAmount("2 ст. л.", 0.5)).toBe("1 ст. л.");
  });
  it("работает с дробями и запятыми", () => {
    expect(scaleAmount("½ шт.", 2)).toBe("1 шт.");
    expect(scaleAmount("1,5 кг", 2)).toBe("3 кг");
    expect(scaleAmount("1 ч. л.", 0.25)).toBe("¼ ч. л.");
  });
  it("не трогает текст без чисел, температуру и сантиметры", () => {
    expect(scaleAmount("по вкусу", 3)).toBe("по вкусу");
    expect(scaleAmount("2 см", 2)).toBe("2 см");
    expect(scaleAmount("180°", 2)).toBe("180°");
    expect(scaleAmount("400 г", 1)).toBe("400 г");
  });
  it("округляет по-кухонному", () => {
    expect(formatQty(0.5)).toBe("½");
    expect(formatQty(2.3)).toBe("2,5");
    expect(formatQty(333)).toBe("330");
  });
});

describe("parseSpokenIngredients", () => {
  const maps = [ingKk, ingEn];
  it("находит продукты в русской фразе", () => {
    const ids = parseSpokenIngredients("У меня есть яйца, сыр и помидоры", ings, maps);
    expect(ids).toEqual(expect.arrayContaining(["eggs", "cheese", "tomato"]));
  });
  it("понимает разговорные слова", () => {
    expect(parseSpokenIngredients("картошка и курица", ings, maps)).toEqual(expect.arrayContaining(["potato", "chicken-fillet"]));
  });
  it("понимает английский и казахский", () => {
    expect(parseSpokenIngredients("eggs and cheese", ings, maps)).toEqual(expect.arrayContaining(["eggs", "cheese"]));
    expect(parseSpokenIngredients(`${ingKk.eggs} ${ingKk.milk}`, ings, maps)).toEqual(expect.arrayContaining(["eggs", "milk"]));
  });
  it("не находит ничего в пустой фразе", () => {
    expect(parseSpokenIngredients("ну это самое", ings, maps)).toEqual([]);
  });
});

describe("список покупок", () => {
  it("объединяет повторы и помнит блюда", () => {
    let list = addToShopping([], ["milk", "eggs"], "pancakes");
    list = addToShopping(list, ["eggs"], "omelette");
    expect(list).toHaveLength(2);
    expect(list.find((i) => i.id === "eggs")!.for).toEqual(["pancakes", "omelette"]);
  });
  it("готовит текст для WhatsApp без купленного", () => {
    const list = [{ id: "milk", for: [], done: false }, { id: "eggs", for: [], done: true }];
    const text = shoppingText(list, "Купить:", (id) => id);
    expect(text).toBe("Купить:\n• milk");
    expect(whatsappUrl(text)).toBe("https://wa.me/?text=%D0%9A%D1%83%D0%BF%D0%B8%D1%82%D1%8C%3A%0A%E2%80%A2%20milk");
  });
});

describe("переводы", () => {
  it("есть для всех продуктов и блюд", () => {
    for (const i of ings) {
      expect(ingKk[i.id as keyof typeof ingKk], i.id).toBeTruthy();
      expect(ingEn[i.id as keyof typeof ingEn], i.id).toBeTruthy();
    }
    for (const r of recipes) {
      expect(recKk[r.id as keyof typeof recKk], r.id).toBeTruthy();
      expect(recEn[r.id as keyof typeof recEn], r.id).toBeTruthy();
    }
  });
  it("у всех языков одинаковые ключи интерфейса", () => {
    expect(Object.keys(DICTS.kk).sort()).toEqual(Object.keys(DICTS.ru).sort());
    expect(Object.keys(DICTS.en).sort()).toEqual(Object.keys(DICTS.ru).sort());
  });
  it("переводит единицы измерения", () => {
    expect(localizeAmount("2 ст. л.", "en")).toBe("2 tbsp");
    expect(localizeAmount("400 г", "en")).toBe("400 g");
    expect(localizeAmount("по вкусу", "kk")).toBe("дәміне қарай");
    expect(localizeAmount("несколько листьев", "en")).toBe("a few leaves");
    expect(localizeAmount("500 г (казы)", "en")).toBe("500 g (kazy)");
    expect(localizeAmount("1 л", "en")).toBe("1 l");
  });
});
