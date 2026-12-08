"use client";

import { useEffect, useRef, useState } from "react";
import type { Ingredient, Recipe } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { basicsOf, costLabel, estimateCost } from "@/lib/prices";

/** Ссылка, открывающая сайт сразу на этом рецепте. */
export function recipeLink(id: string): string {
  if (typeof window === "undefined") return "";
  const { origin, pathname, search } = window.location;
  return `${origin}${pathname}${search}#r=${encodeURIComponent(id)}`;
}

interface Props {
  recipe: Recipe;
  byId: Map<string, Ingredient>;
  className?: string;
  compact?: boolean;
}

export default function ShareButton({ recipe, byId, className = "", compact = false }: Props) {
  const i18n = useI18n();
  const { t, title } = i18n;
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menu]);

  const cost = costLabel(estimateCost(recipe, basicsOf(byId)), t);
  const text = `🍽 ${t("shareText", { title: title(recipe), time: recipe.prep_time_minutes, cost: cost ? `, 💰 ${cost}` : "" })}`;
  const url = recipeLink(recipe.id);

  const share = async () => {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share) {
      try {
        await nav.share({ title: title(recipe), text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    setMenu((m) => !m);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
    } catch {
      /* без буфера обмена */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={share}
        aria-label={t("shareRecipe")}
        title={t("shareRecipe")}
        className={className || "grid size-10 place-items-center rounded-full bg-white/85 text-lg shadow-md backdrop-blur hover:bg-white"}
      >
        {compact ? "↗" : `↗ ${t("shareRecipe")}`}
      </button>
      {menu && (
        <div className="absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-stone-200 bg-white text-sm shadow-xl">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-3 font-medium hover:bg-stone-50"
          >
            💬 WhatsApp
          </a>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 border-t border-stone-100 px-4 py-3 font-medium hover:bg-stone-50"
          >
            ✈️ Telegram
          </a>
          <button type="button" onClick={copy} className="flex w-full items-center gap-2 border-t border-stone-100 px-4 py-3 text-left font-medium hover:bg-stone-50">
            {copied ? t("shareCopied") : "🔗 " + (i18n.lang === "en" ? "Copy link" : i18n.lang === "kk" ? "Сілтемені көшіру" : "Скопировать ссылку")}
          </button>
        </div>
      )}
    </div>
  );
}
