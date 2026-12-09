// Кухонные подсказки: замены продуктов, «остатки» и что можно хранить в морозилке.

import type { Ingredient, Recipe } from "./types";

/**
 * Чем заменить продукт, если его нет. Только проверенные кухонные замены,
 * близкие по роли в блюде (жирность, кислинка, связка теста).
 */
export const SUBSTITUTES: Record<string, string[]> = {
  "sour-cream": ["yogurt", "cream", "mayonnaise"],
  cream: ["sour-cream", "milk", "cream-cheese"],
  yogurt: ["sour-cream", "kefir"],
  kefir: ["yogurt", "milk"],
  milk: ["kefir", "cream"],
  mayonnaise: ["sour-cream", "yogurt"],
  butter: ["vegetable-oil", "olive-oil"],
  "olive-oil": ["vegetable-oil"],
  mozzarella: ["cheese"],
  parmesan: ["cheese"],
  feta: ["cottage-cheese", "cheese"],
  mascarpone: ["cream-cheese", "cottage-cheese"],
  "cream-cheese": ["processed-cheese", "cottage-cheese", "mascarpone"],
  "processed-cheese": ["cream-cheese", "cheese"],
  "cottage-cheese": ["feta", "cream-cheese"],
  lemon: ["lime", "vinegar"],
  lime: ["lemon"],
  "tomato-paste": ["ketchup", "canned-tomatoes"],
  "canned-tomatoes": ["tomato", "tomato-paste"],
  tomato: ["canned-tomatoes"],
  breadcrumbs: ["flour", "oats"],
  starch: ["flour"],
  "baking-powder": ["baking-soda"],
  "vanilla-sugar": ["sugar"],
  honey: ["sugar"],
  spaghetti: ["pasta"],
  pasta: ["spaghetti", "egg-noodles"],
  "egg-noodles": ["pasta", "spaghetti", "funchoza"],
  "lasagna-sheets": ["lavash"],
  bulgur: ["rice", "buckwheat"],
  "red-lentils": ["chickpeas"],
  "chicken-fillet": ["turkey", "chicken-thighs"],
  "chicken-thighs": ["chicken-fillet"],
  turkey: ["chicken-fillet"],
  beef: ["lamb", "horse-meat"],
  lamb: ["beef"],
  pork: ["beef"],
  "minced-meat": ["beef"],
  bacon: ["ham", "smoked-sausage"],
  ham: ["boiled-sausage", "bacon"],
  "smoked-sausage": ["ham", "sausages"],
  "boiled-sausage": ["ham", "sausages"],
  sausages: ["boiled-sausage", "ham"],
  salmon: ["white-fish"],
  "white-fish": ["salmon"],
  shrimp: ["squid", "crab-sticks"],
  cilantro: ["greens"],
  basil: ["greens", "italian-herbs"],
  "green-onion": ["onion"],
  spinach: ["lettuce"],
  zucchini: ["eggplant", "pumpkin"],
  pumpkin: ["carrot", "zucchini"],
  "bell-pepper": ["tomato"],
  "green-radish": ["radish"],
  radish: ["green-radish", "cucumber"],
  lavash: ["bread"],
  savoiardi: ["bread"],
};

/** Замены, которые подходят: сначала те, что уже есть дома. */
export function substitutesFor(id: string, have: ReadonlySet<string>): { id: string; have: boolean }[] {
  return (SUBSTITUTES[id] ?? []).map((s) => ({ id: s, have: have.has(s) })).sort((a, b) => Number(b.have) - Number(a.have));
}

/** «Остатки»: что сделать из вчерашнего. Блюда — по порядку уместности. */
export const LEFTOVERS = [
  { id: "plov", icon: "🍚", ids: ["stuffed-peppers", "egg-fried-rice", "lazy-cabbage-rolls"] },
  { id: "rice", icon: "🍙", ids: ["egg-fried-rice", "stuffed-peppers", "lazy-cabbage-rolls", "salmon-poke"] },
  { id: "meat", icon: "🍖", ids: ["olivier", "okroshka", "hot-sandwiches", "chicken-quesadilla", "solyanka"] },
  { id: "chicken", icon: "🍗", ids: ["caesar", "chicken-quesadilla", "chicken-shawarma", "cheese-chicken-soup", "wok-noodles"] },
  { id: "potato", icon: "🥔", ids: ["tortilla-espanola", "olivier", "vinaigrette", "german-potato-salad", "herring-potatoes", "okroshka"] },
  { id: "pasta", icon: "🍝", ids: ["navy-pasta", "pasta-sausages-cheese", "mac-and-cheese", "tuna-tomato-pasta"] },
  { id: "bread", icon: "🍞", ids: ["french-toast", "hot-sandwiches", "bruschetta", "grilled-cheese", "croque-monsieur", "homemade-cutlets"] },
  { id: "buckwheat", icon: "🌰", ids: ["buckwheat-mushrooms", "buckwheat-merchant", "stuffed-peppers"] },
] as const;

export type LeftoverId = (typeof LEFTOVERS)[number]["id"];
export const isLeftover = (v: unknown): v is LeftoverId => LEFTOVERS.some((l) => l.id === v);

/** Что разумно хранить в морозилке: мясо, рыба, тесто, хлеб, ягоды и часть овощей. */
const FREEZABLE_IDS = new Set([
  "berries", "green-beans", "broccoli", "cauliflower", "spinach", "pumpkin", "bell-pepper", "zucchini", "greens",
  "butter", "cheese", "mozzarella", "cottage-cheese", "bread", "lavash", "puff-pastry", "lasagna-sheets", "crab-sticks",
]);
export const isFreezable = (i: Pick<Ingredient, "id" | "category">) =>
  i.category === "Мясо/Птица" || i.category === "Рыба/Морепродукты" || FREEZABLE_IDS.has(i.id);

/** Есть дома = холодильник + морозилка. */
export const mergeHave = (fridge: readonly string[], freezer: readonly string[]) => Array.from(new Set([...fridge, ...freezer]));

export const recipeUses = (r: Recipe, id: string) => r.ingredients_list.some((i) => i.ingredient_id === id);
