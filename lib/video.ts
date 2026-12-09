// Ссылки «посмотреть, как готовят» на YouTube, TikTok и Instagram.
// Ведём на поиск по названию блюда, а не на конкретный ролик: ролики удаляют,
// а поиск всегда покажет свежие видео. Казахские блюда ищем на казахском.

import titlesKk from "@/data/i18n/recipes.kk.json";
import titlesEn from "@/data/i18n/recipes.en.json";
import type { Recipe } from "./types";
import type { Lang } from "./i18n";

export const NETWORKS = ["youtube", "tiktok", "instagram"] as const;
export type Network = (typeof NETWORKS)[number];

const WORD: Record<Lang, string> = { ru: "рецепт", kk: "рецепті", en: "recipe" };

/**
 * Язык поиска: казахские блюда — на казахском. Остальные — на языке интерфейса,
 * но при казахском интерфейсе на русском: роликов про карбонару на казахском почти нет.
 */
export function videoLang(recipe: Pick<Recipe, "cuisines">, lang: Lang): Lang {
  if (recipe.cuisines?.includes("kz")) return "kk";
  return lang === "en" ? "en" : "ru";
}

/** Название блюда на языке поиска, без кавычек «». */
export function videoName(recipe: Pick<Recipe, "id" | "title" | "cuisines">, lang: Lang): string {
  const l = videoLang(recipe, lang);
  const name =
    l === "kk" ? (titlesKk as Record<string, string>)[recipe.id] :
    l === "en" ? (titlesEn as Record<string, string>)[recipe.id] : recipe.title;
  return (name || recipe.title).replace(/[«»"“”]/g, "");
}

export function videoQuery(recipe: Pick<Recipe, "id" | "title" | "cuisines">, lang: Lang): string {
  return `${videoName(recipe, lang)} ${WORD[videoLang(recipe, lang)]}`;
}

/** Хэштег для Instagram: одно слово без пробелов и знаков. */
export const hashtag = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export function videoUrl(net: Network, recipe: Pick<Recipe, "id" | "title" | "cuisines">, lang: Lang): string {
  const q = videoQuery(recipe, lang);
  const e = encodeURIComponent(q);
  if (net === "youtube") return `https://www.youtube.com/results?search_query=${e}`;
  if (net === "tiktok") return `https://www.tiktok.com/search?q=${e}`;
  // Instagram не открывает поиск по ссылке без входа, а страница хэштега работает всегда.
  return `https://www.instagram.com/explore/tags/${encodeURIComponent(hashtag(videoName(recipe, lang)))}/`;
}
