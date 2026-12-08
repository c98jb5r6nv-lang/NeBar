// Разбор фразы «яйца, сыр и помидоры» в список продуктов. Без ИИ: нормализация,
// грубая «основа» слова (обрезаем окончание) и поиск самых длинных совпадений.

import type { Ingredient } from "./types";

/** Разговорные синонимы для частых продуктов (рус/каз/англ). */
const ALIASES: Record<string, string[]> = {
  potato: ["картошка", "картоха", "potato"],
  eggs: ["яйцо", "egg"],
  tomato: ["помидор", "томат", "tomato"],
  cucumber: ["огурец", "огурчики", "cucumber"],
  "chicken-fillet": ["курица", "курицу", "куриная грудка", "грудка", "тауық", "chicken"],
  "minced-meat": ["фарш", "мясной фарш", "mince"],
  beef: ["мясо", "говяжье мясо", "ет"],
  pasta: ["макарошки", "паста", "макарон"],
  "egg-noodles": ["лапшу", "noodle"],
  "boiled-sausage": ["колбаса", "колбасу", "докторская"],
  "smoked-sausage": ["копчёная колбаса", "сервелат", "салями"],
  cheese: ["сырок", "сыр"],
  "sour-cream": ["сметанка"],
  "cottage-cheese": ["творожок"],
  greens: ["укроп", "петрушка", "зелень"],
  "green-onion": ["зелёный лук", "лук перо"],
  "bell-pepper": ["перец болгарский", "сладкий перец", "болгарский"],
  "vegetable-oil": ["подсолнечное масло", "масло растительное"],
  butter: ["масло сливочное"],
  "canned-peas": ["горошек", "горох"],
  "canned-corn": ["кукуруза", "кукурузу", "corn"],
  "chicken-liver": ["печень куриная"],
  apple: ["яблоко", "apple"],
  banana: ["банан", "banana"],
  bread: ["батон", "хлебушек"],
  kefir: ["айран"],
};

const norm = (s: string) =>
  s.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

/** «Основа» слова: отрезаем 1–2 буквы окончания, но оставляем минимум 3. */
const stem = (w: string) => (w.length <= 3 ? w : w.slice(0, Math.max(3, w.length - (w.length > 5 ? 2 : 1))));

export function parseSpokenIngredients(
  text: string,
  ingredients: readonly Ingredient[],
  extraNames: readonly Record<string, string>[] = [],
): string[] {
  const tokens = norm(text).split(" ").filter(Boolean);
  if (tokens.length === 0) return [];

  // Все варианты названий: «Лосось / сёмга» → «лосось», «сёмга»; скобки убираем.
  const variants: { id: string; words: string[] }[] = [];
  for (const ing of ingredients) {
    const names = [ing.name, ...extraNames.map((m) => m[ing.id] ?? ""), ...(ALIASES[ing.id] ?? [])];
    for (const n of names) {
      for (const part of n.replace(/\(.*?\)/g, "").split("/")) {
        const words = norm(part).split(" ").filter(Boolean);
        // Обрывки вроде «с» из «Томаты в с/с» сами по себе продукт не означают.
        if (words.some((w) => w.length >= 3)) variants.push({ id: ing.id, words: words.map(stem) });
      }
    }
  }
  // Сначала длинные фразы («зелёный лук» раньше «лук»).
  variants.sort((a, b) => b.words.length - a.words.length || b.words.join("").length - a.words.join("").length);

  const used = new Array(tokens.length).fill(false);
  const found: string[] = [];
  for (const v of variants) {
    for (let i = 0; i + v.words.length <= tokens.length; i++) {
      const ok = v.words.every((w, k) => !used[i + k] && (w.length < 3 ? tokens[i + k] === w : tokens[i + k].startsWith(w)));
      if (!ok) continue;
      for (let k = 0; k < v.words.length; k++) used[i + k] = true;
      if (!found.includes(v.id)) found.push(v.id);
    }
  }
  return found;
}
