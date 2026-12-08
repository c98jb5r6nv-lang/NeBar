"use client";

import { useEffect, useState } from "react";
import type { Ingredient, Recipe } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { shoppingText, whatsappUrl, type ShopItem } from "@/lib/shopping";
import { formatPriceDate, PRICES, unitPrice } from "@/lib/prices";

interface Props {
  items: ShopItem[];
  onChange: (next: ShopItem[]) => void;
  byId: Map<string, Ingredient>;
  recipeById: Map<string, Recipe>;
  onClose: () => void;
}

export default function ShoppingList({ items, onChange, byId, recipeById, onClose }: Props) {
  const { t, ing, title, locale } = useI18n();
  const units = { kg: t("unitKg"), l: t("unitL"), pcs: t("unitPcs") };
  const [copied, setCopied] = useState(false);
  const name = (id: string) => ing(byId.get(id), id);
  const text = shoppingText(items, t("shoppingTitle"), name);
  const left = items.filter((i) => !i.done).length;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Запасной путь для браузеров без Clipboard API.
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* ничего */ }
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="shop-title" className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-stone-200 px-5 py-4">
          <h2 id="shop-title" className="flex-1 text-xl font-bold">🛒 {t("shopping")}</h2>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-11 place-items-center rounded-full bg-stone-100 text-xl hover:bg-stone-200">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {items.length === 0 ? (
            <p className="py-10 text-center text-stone-500">{t("shoppingEmpty")}</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {items.map((it) => {
                const ingr = byId.get(it.id);
                const forTitles = it.for.map((rid) => recipeById.get(rid)).filter((r): r is Recipe => !!r).map(title);
                return (
                  <li key={it.id} className="flex items-center gap-3 py-3">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={it.done}
                        onChange={() => onChange(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
                        className="size-6 shrink-0 accent-emerald-600"
                      />
                      <span className="min-w-0">
                        <span className={`block text-lg ${it.done ? "text-stone-400 line-through" : ""}`}>{ingr?.icon} {name(it.id)}</span>
                        {forTitles.length > 0 && (
                          <span className="block truncate text-xs text-stone-400">{t("shoppingFor", { list: forTitles.join(", ") })}</span>
                        )}
                      </span>
                    </label>
                    {unitPrice(it.id, units) && (
                      <span className="shrink-0 text-sm text-stone-500">≈ {unitPrice(it.id, units)}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => onChange(items.filter((x) => x.id !== it.id))}
                      aria-label={t("remove")}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {items.some((i) => PRICES.items[i.id]) && (
            <p className="pb-2 text-xs text-stone-400">{t("priceNote", { date: formatPriceDate(PRICES.date, locale) })}</p>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-2 border-t border-stone-200 p-4">
            <div className="flex gap-2">
              <a
                href={whatsappUrl(text)}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={left === 0}
                className={`flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3 font-semibold text-white hover:brightness-95 ${left === 0 ? "pointer-events-none opacity-40" : ""}`}
              >
                💬 {t("share")}
              </a>
              <button type="button" onClick={copy} disabled={left === 0} className="rounded-2xl bg-stone-100 px-4 py-3 font-semibold text-stone-800 hover:bg-stone-200 disabled:opacity-40">
                {copied ? t("copied") : `📋 ${t("copy")}`}
              </button>
            </div>
            <div className="flex gap-2 text-sm">
              <button type="button" onClick={() => onChange(items.filter((i) => !i.done))} disabled={left === items.length} className="flex-1 rounded-xl py-2 font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-40">
                {t("clearBought")}
              </button>
              <button type="button" onClick={() => onChange([])} className="flex-1 rounded-xl py-2 font-medium text-red-600 hover:bg-red-50">
                {t("clearAll")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
