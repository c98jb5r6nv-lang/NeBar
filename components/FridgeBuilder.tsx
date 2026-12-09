"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, type Category, type Ingredient } from "@/lib/types";
import { PRESETS } from "@/lib/presets";
import { useI18n } from "@/lib/i18n";
import VoiceInput from "./VoiceInput";

interface Props {
  ingredients: Ingredient[];
  selected: string[];
  onToggle: (id: string) => void;
  onSet: (ids: string[]) => void;
  /** Поиск, начатый на главном экране. */
  initialQuery?: string;
  /** Продукты, которые скоро испортятся. */
  urgent?: string[];
  onToggleUrgent?: (id: string) => void;
  autoFocus?: boolean;
  /** Морозилка: свой заголовок, без готовых наборов. */
  variant?: "fridge" | "freezer";
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").trim();

export default function FridgeBuilder({ ingredients, selected, onToggle, onSet, initialQuery = "", autoFocus = false, urgent = [], onToggleUrgent, variant = "fridge" }: Props) {
  const { t, ing, cat: catName, preset } = useI18n();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<Category | "all">("all");
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  // Базовые продукты не показываем плитками: они «есть всегда».
  const basics = ingredients.filter((i) => i.is_basic);
  const pickable = ingredients.filter((i) => !i.is_basic);
  // Ищем и по переводу, и по русскому названию.
  const q = norm(query);
  const found = q ? pickable.filter((i) => norm(ing(i)).includes(q) || norm(i.name).includes(q)) : pickable;

  const selectedIn = (c: Category) => pickable.filter((i) => i.category === c && selectedSet.has(i.id)).length;
  const visibleCats = q || category === "all" ? CATEGORIES : [category];

  const grouped = visibleCats.map((c) => ({
    cat: c,
    items: found.filter((i) => i.category === c),
  })).filter((g) => g.items.length > 0);

  const addMany = (ids: string[]) => onSet(Array.from(new Set([...selected, ...ids])));

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="fridge-title" className="text-xl font-bold">{variant === "freezer" ? `❄️ ${t("freezer")}` : t("fridge")}</h2>
          <p className="text-sm text-stone-500">
            {variant === "freezer" ? t("freezerHint") : selected.length === 0 ? t("fridgeEmpty") : t("fridgeCount", { n: selected.length })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSet([])}
          disabled={selected.length === 0}
          className="shrink-0 rounded-xl border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-40"
        >
          {t("clear")}
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden>🔍</span>
          <input
            type="search"
            value={query}
            autoFocus={autoFocus}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPh")}
            aria-label={t("searchLabel")}
            className="w-full rounded-2xl border border-stone-300 bg-white py-3 pl-10 pr-4 text-base outline-none transition placeholder:text-stone-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
          />
        </div>
        <VoiceInput ingredients={ingredients} onFound={addMany} />
      </div>

      {variant === "fridge" && <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => addMany(p.ingredient_ids)}
            className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-900 transition hover:bg-amber-100 active:scale-95"
            title={p.ingredient_ids.map((id) => ing(ingredients.find((i) => i.id === id), id)).join(", ")}
          >
            {p.icon} {preset(p.id, p.name)}
          </button>
        ))}
      </div>}

      {selected.length > 0 && onToggleUrgent && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3">
          <p className="text-sm font-bold text-orange-900">{t("urgentTitle")}</p>
          <p className="text-xs text-orange-900/70">{t("urgentHint")}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selected.map((id) => {
              const i = ingredients.find((x) => x.id === id);
              if (!i) return null;
              const on = urgent.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggleUrgent(id)}
                  className={`rounded-full border px-2.5 py-1.5 text-xs font-medium transition active:scale-95 ${on ? "border-orange-500 bg-orange-500 text-white" : "border-orange-200 bg-white text-stone-700"}`}
                >
                  {on ? "⏳ " : ""}{i.icon} {ing(i)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1" role="tablist" aria-label={t("categories")}>
        {(["all", ...CATEGORIES] as const).map((c) => {
          const active = category === c && !q;
          const count = c === "all" ? selected.length : selectedIn(c);
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { setCategory(c); setQuery(""); }}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                active ? "bg-emerald-600 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100"
              }`}
            >
              {c === "all" ? t("all") : catName(c)}
              {count > 0 && (
                <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/25" : "bg-emerald-100 text-emerald-800"}`}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {grouped.length === 0 && (
        <p className="rounded-2xl bg-white p-4 text-center text-sm text-stone-500">{t("notFound", { q: query })}</p>
      )}

      {grouped.map(({ cat, items }) => (
        <div key={cat}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">{catName(cat)}</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((i) => {
              const on = selectedSet.has(i.id);
              return (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(i.id)}
                  className={`relative flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border p-2 text-center transition active:scale-95 ${
                    on
                      ? "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm ring-2 ring-emerald-500/30"
                      : "border-stone-200 bg-white text-stone-700 hover:border-emerald-300 hover:bg-emerald-50/40"
                  }`}
                >
                  {on && urgent.includes(i.id) && (
                    <span className="absolute left-1.5 top-1.5 text-xs" aria-hidden>⏳</span>
                  )}
                  {on && (
                    <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-emerald-600 text-[11px] font-bold text-white" aria-hidden>✓</span>
                  )}
                  <span className="text-2xl leading-none" aria-hidden>{i.icon}</span>
                  <span className="break-words text-xs font-medium leading-tight [hyphens:auto]">{ing(i)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <p className="rounded-2xl bg-stone-100 px-4 py-3 text-xs leading-relaxed text-stone-600">
        <span className="font-semibold">{t("always")}</span>{" "}
        {basics.map((b) => `${b.icon} ${ing(b)}`).join(" · ")}. {t("alwaysNote")}
      </p>
    </div>
  );
}
