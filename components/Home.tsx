"use client";

import { useState } from "react";
import { CUISINES, type CuisineId, type Ingredient, type Recipe } from "@/lib/types";
import { scoreRecipe, type RecipeMatch } from "@/lib/matcher";
import { useI18n } from "@/lib/i18n";
import { basicsOf, costLabel, estimateCost } from "@/lib/prices";
import { dishOfDay } from "@/lib/week";
import { QUICK_MAX_MIN } from "@/lib/collections";
import photoIds from "@/data/photos.json";
import DishCover from "./DishCover";
import ShareButton from "./ShareButton";
import type { View } from "./RecipeFeed";

interface Props {
  recipes: Recipe[];
  ingredients: Ingredient[];
  selected: string[];
  onToggle: (id: string) => void;
  byId: Map<string, Ingredient>;
  selectedCount: number;
  readyCount: number;
  favoritesCount: number;
  recentCount: number;
  toBuy: number;
  onCook: (m: RecipeMatch) => void;
  onOpenFridge: (query?: string, freezer?: boolean) => void;
  onOpenView: (v: Exclude<View, null>) => void;
  onOpenShopping: () => void;
  onLucky: () => void;
  urgentNames: string[];
  cookedCount: number;
  freezerCount: number;
}

function BigTile({ icon, title, sub, onClick, cls }: { icon: string; title: string; sub: string; onClick: () => void; cls: string }) {
  return (
    <button type="button" onClick={onClick} className={`flex min-h-32 flex-col justify-between rounded-3xl p-4 text-left text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md hover:brightness-105 active:scale-[0.98] lg:min-h-44 lg:p-5 ${cls}`}>
      <span className="text-3xl leading-none" aria-hidden>{icon}</span>
      <span>
        <span className="block text-lg font-bold leading-tight lg:text-xl">{title}</span>
        <span className="mt-0.5 block text-xs font-medium text-white/85">{sub}</span>
      </span>
    </button>
  );
}

function SmallTile({ icon, label, count, onClick }: { icon: string; label: string; count?: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-w-0 items-center gap-2 rounded-2xl border border-stone-200 bg-white px-3 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100 active:scale-95">
      <span className="text-lg leading-none" aria-hidden>{icon}</span>
      <span className="min-w-0 text-left leading-tight">{label}</span>
      {!!count && <span className="ml-auto rounded-full bg-stone-100 px-1.5 text-xs text-stone-600">{count}</span>}
    </button>
  );
}

export default function Home({
  recipes, ingredients, selected, onToggle, byId, selectedCount, readyCount, favoritesCount, recentCount, toBuy, onCook, onOpenFridge, onOpenView, onOpenShopping, onLucky, urgentNames, cookedCount, freezerCount,
}: Props) {
  const { t, title, cuisine, ing } = useI18n();
  const [q, setQ] = useState("");
  const quickCount = recipes.filter((r) => r.prep_time_minutes <= QUICK_MAX_MIN).length;

  const withPhoto = recipes.filter((r) => (photoIds as string[]).includes(r.id));
  const day = withPhoto.length ? dishOfDay(withPhoto) : null;
  const openDay = () => {
    if (!day) return;
    const m = scoreRecipe(day, new Set(), basicsOf(byId));
    onCook({ ...m, group: m.missing.length === 0 ? "ready" : "almost" });
  };
  const dayCost = day ? costLabel(estimateCost(day, basicsOf(byId)), t) : null;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 lg:grid lg:max-w-none lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-8">
      {/* На телефоне колонки «растворяются» (contents) и блоки идут одним списком по order. */}
      <div className="contents lg:flex lg:flex-col lg:gap-5">
        {day && (
          <div className="overflow-hidden rounded-3xl border border-amber-200 lg:hidden bg-gradient-to-br from-amber-50 to-white shadow-sm">
            <div className="flex items-center gap-3 p-3">
              <button type="button" onClick={openDay} className="shrink-0"><DishCover recipe={day} byId={byId} size="thumb" /></button>
              <button type="button" onClick={openDay} className="min-w-0 flex-1 text-left">
                <span className="block text-xs font-bold uppercase tracking-wide text-amber-700">{t("dishOfDay")}</span>
                <span className="block truncate text-base font-bold">{title(day)}</span>
                <span className="block text-xs text-stone-500">⏱ {day.prep_time_minutes} {t("min")}{dayCost ? ` · 💰 ${dayCost}` : ""}</span>
              </button>
              <ShareButton recipe={day} byId={byId} compact className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-lg shadow-sm ring-1 ring-stone-200" />
            </div>
          </div>
        )}

        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); onOpenFridge(q); }}
          className="relative"
        >
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-stone-400" aria-hidden>🔍</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("homeSearch")}
            aria-label={t("homeSearch")}
            className="w-full rounded-2xl border border-stone-300 bg-white py-4 pl-12 pr-4 text-lg outline-none transition placeholder:text-stone-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
          />
        </form>

        {q.trim() && (() => {
          const n = (x: string) => x.toLowerCase().replace(/ё/g, "е");
          const nq = n(q.trim());
          const hits = ingredients.filter((i) => !i.is_basic && (n(ing(i)).includes(nq) || n(i.name).includes(nq))).slice(0, 10);
          const dishes = recipes.filter((r) => n(title(r)).includes(nq) || n(r.title).includes(nq)).slice(0, 6);
          const open = (r: Recipe) => {
            const m = scoreRecipe(r, new Set(selected), basicsOf(byId));
            onCook({ ...m, group: m.missing.length === 0 ? "ready" : "almost" });
          };
          return (
            <div className="-mt-2 space-y-3">
              {dishes.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">{t("searchDishes")}</p>
                  <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
                    {dishes.map((r) => (
                      <li key={r.id}>
                        <button type="button" onClick={() => open(r)} className="flex w-full items-center gap-3 p-2 text-left hover:bg-stone-50">
                          <DishCover recipe={r} byId={byId} size="thumb" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{title(r)}</span>
                            <span className="block text-xs text-stone-500">⏱ {r.prep_time_minutes} {t("min")} · 🔥 {r.calories} {t("kcal")}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                {hits.length > 0 && <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">{t("searchProducts")}</p>}
                <div className="flex flex-wrap gap-2">
                  {hits.map((i) => {
                    const on = selected.includes(i.id);
                    return (
                      <button
                        key={i.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onToggle(i.id)}
                        className={`rounded-full border px-3 py-2 text-sm font-medium transition active:scale-95 ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-stone-300 bg-white text-stone-800"}`}
                      >
                        {on ? "✓ " : ""}{i.icon} {ing(i)}
                      </button>
                    );
                  })}
                  {(hits.length > 0 || dishes.length === 0) && (
                    <button type="button" onClick={() => onOpenFridge(q)} className="rounded-full px-3 py-2 text-sm font-semibold text-emerald-700 hover:underline">
                      {hits.length ? t("allProducts") : t("notFound", { q })} →
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {urgentNames.length > 0 && (
          <button type="button" onClick={() => onOpenFridge()} className="flex w-full items-center justify-between gap-2 rounded-2xl bg-orange-50 px-4 py-3 text-left ring-1 ring-orange-200">
            <span className="min-w-0 text-sm font-semibold text-orange-900">{t("urgentHome", { list: urgentNames.join(", ") })}</span>
            <span className="shrink-0 rounded-full bg-orange-500 px-3 py-1 text-sm font-semibold text-white">{t("urgentHomeBtn")}</span>
          </button>
        )}

        {selectedCount > 0 && (
          <button type="button" onClick={() => onOpenFridge()} className="flex w-full items-center justify-between gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-left ring-1 ring-emerald-200">
            <span className="text-sm font-semibold text-emerald-900">🧊 {t("fridgeCount", { n: selectedCount })}</span>
            <span className="shrink-0 rounded-full bg-emerald-600 px-3 py-1 text-sm font-semibold text-white">{t("showRecipes")} · {readyCount}</span>
          </button>
        )}

        {day && (
          <button type="button" onClick={openDay} className="hidden overflow-hidden rounded-3xl border border-amber-200 bg-white text-left shadow-sm transition hover:shadow-md lg:block">
            <DishCover recipe={day} byId={byId} />
            <span className="block p-4">
              <span className="block text-xs font-bold uppercase tracking-wide text-amber-700">{t("dishOfDay")}</span>
              <span className="mt-0.5 block text-2xl font-bold">{title(day)}</span>
              <span className="mt-1 block text-sm text-stone-500">⏱ {day.prep_time_minutes} {t("min")} · 🔥 {day.calories} {t("kcal")}{dayCost ? ` · 💰 ${dayCost}` : ""}</span>
            </span>
          </button>
        )}
        <button type="button" onClick={onLucky} className="order-2 flex w-full lg:order-none items-center gap-3 rounded-3xl bg-gradient-to-r from-violet-600 to-fuchsia-600 p-4 text-left text-white shadow-sm transition hover:brightness-110 active:scale-[0.99]">
          <span className="text-3xl leading-none" aria-hidden>🎲</span>
          <span>
            <span className="block text-lg font-bold leading-tight">{t("lucky")}</span>
            <span className="block text-xs font-medium text-white/85">{t("luckySub")}</span>
          </span>
        </button>
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-5">
        <div className="order-1 grid grid-cols-2 gap-3 lg:order-none">
          <BigTile icon="🥕" title={t("tileFridge")} sub={t("tileFridgeSub")} onClick={() => onOpenFridge()} cls="bg-gradient-to-br from-emerald-500 to-emerald-600" />
          <BigTile icon="💰" title={t("budget")} sub={t("tileBudgetSub")} onClick={() => onOpenView("budget")} cls="bg-gradient-to-br from-amber-500 to-orange-500" />
          <BigTile icon="⚡" title={t("quick")} sub={t("dishesCount", { n: quickCount })} onClick={() => onOpenView("quick")} cls="bg-gradient-to-br from-orange-500 to-rose-500" />
          <BigTile icon="🎉" title={t("holidays")} sub={t("tileHolidaySub")} onClick={() => onOpenView("holiday")} cls="bg-gradient-to-br from-fuchsia-500 to-violet-600" />
        </div>
        <div className="order-3 lg:order-none">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{t("moreSections")}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 xl:grid-cols-3">
            <SmallTile icon="📅" label={t("week")} onClick={() => onOpenView("week")} />
            <SmallTile icon="⚖️" label={t("kbju")} onClick={() => onOpenView("kbju")} />
            <SmallTile icon="🧒" label={t("kids")} onClick={() => onOpenView("kids")} />
            <SmallTile icon="🛒" label={t("shopping")} count={toBuy} onClick={onOpenShopping} />
            <SmallTile icon="♥" label={t("favorites")} count={favoritesCount} onClick={() => onOpenView("fav")} />
            <SmallTile icon="🕘" label={t("recent")} count={recentCount} onClick={() => onOpenView("recent")} />
            <SmallTile icon="🍲" label={t("leftovers")} onClick={() => onOpenView("leftovers")} />
            <SmallTile icon="❄️" label={t("freezer")} count={freezerCount} onClick={() => onOpenFridge("", true)} />
            <SmallTile icon="✅" label={t("myDishes")} count={cookedCount} onClick={() => onOpenView("cooked")} />
          </div>
        </div>

        <div className="order-3 lg:order-none">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{t("topByCuisine")}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CUISINES.map((c) => (
              <SmallTile key={c.id} icon={c.flag} label={cuisine(c.id as CuisineId)} onClick={() => onOpenView(c.id)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
