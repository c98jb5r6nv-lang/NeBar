"use client";

import { useEffect, useState } from "react";
import { CUISINES, type CuisineId, type Ingredient } from "@/lib/types";
import type { MatchResult, RecipeMatch } from "@/lib/matcher";
import { useI18n } from "@/lib/i18n";
import RecipeCard, { type CardActions } from "./RecipeCard";
import { basicsOf, costLabel, estimateCost, formatPriceDate, formatTenge, PRICES, type BudgetPick } from "@/lib/prices";
import { DIETS, type Diet } from "@/lib/diets";
import { dishOfDay } from "@/lib/week";
import type { Recipe } from "@/lib/types";
import { scoreRecipe } from "@/lib/matcher";
import photoIds from "@/data/photos.json";
import DishCover from "./DishCover";
import ShareButton from "./ShareButton";
import { HOLIDAYS, type HolidayId, type KidsAge } from "@/lib/collections";

export interface Filters {
  maxTime: 15 | 30 | null;
  onlyFull: boolean;
}

/** Что показываем вместо обычной выдачи: кухню, избранное или историю. */
export type View = CuisineId | "fav" | "recent" | "budget" | "week" | "holiday" | "quick" | "kids" | "kbju" | null;

const DIET_KEYS = { halal: "dietHalal", veg: "dietVeg", pp: "dietPp", fast: "dietFast" } as const;

const BUDGETS = [1000, 2000, 3000, 5000, 10000];

interface Props extends CardActions {
  result: MatchResult;
  byId: Map<string, Ingredient>;
  filters: Filters;
  onFiltersChange: (f: Filters) => void;
  hasSelection: boolean;
  view: View;
  onViewChange: (v: View) => void;
  collection: RecipeMatch[] | null;
  recentCount: number;
  onClearRecent: () => void;
  budget: number;
  onBudgetChange: (n: number) => void;
  budgetResult: { fits: BudgetPick<RecipeMatch>[]; maybe: BudgetPick<RecipeMatch>[] } | null;
  diets: Diet[];
  onDietsChange: (d: Diet[]) => void;
  allRecipes: Recipe[];
  weekMenu: React.ReactNode;
  holiday: HolidayId;
  onHolidayChange: (h: HolidayId) => void;
  kidsAge: KidsAge;
  onKidsAgeChange: (a: KidsAge) => void;
  kbjuPanel: React.ReactNode;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition active:scale-95 ${
        active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
      }`}
    >
      {children}
    </button>
  );
}

function ViewButton({ on, onClick, icon, label, count, activeCls }: {
  on: boolean; onClick: () => void; icon: string; label: string; count?: number; activeCls: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-w-0 items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition active:scale-95 ${
        on ? `${activeCls} text-white shadow-sm` : "border-stone-200 bg-white text-stone-800 hover:bg-stone-100"
      }`}
    >
      <span className="text-lg leading-none" aria-hidden>{icon}</span>
      <span className="truncate">{label}</span>
      {count !== undefined && count > 0 && (
        <span className={`rounded-full px-1.5 text-xs ${on ? "bg-white/25" : "bg-stone-100 text-stone-600"}`}>{count}</span>
      )}
    </button>
  );
}

const PAGE = 12;

function Group({ title, tone, note, showMatch = true, items, byId, resetKey, actions, extra }: {
  title: string; tone: "ready" | "almost" | "cuisine"; note?: string; showMatch?: boolean; items: RecipeMatch[];
  byId: Map<string, Ingredient>; resetKey: string; actions: CardActions; extra?: (m: RecipeMatch) => string;
}) {
  const { t } = useI18n();
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [resetKey]);
  if (items.length === 0) return null;
  const rest = items.length - limit;
  return (
    <div className="space-y-3">
      <div>
        <h3 className={`flex items-center gap-2 text-base font-bold ${
          tone === "ready" ? "text-emerald-800" : tone === "almost" ? "text-amber-800" : "text-stone-900"
        }`}>
          {title}
          <span className={`rounded-full px-2 py-0.5 text-xs ${
            tone === "ready" ? "bg-emerald-100" : tone === "almost" ? "bg-amber-100" : "bg-stone-200"
          }`}>{items.length}</span>
        </h3>
        {note && <p className="mt-0.5 text-sm text-stone-500">{note}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.slice(0, limit).map((m) => (
          <RecipeCard key={m.recipe.id} match={m} byId={byId} showMatch={showMatch} extraBadge={extra?.(m)} {...actions} />
        ))}
      </div>
      {rest > 0 && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + PAGE)}
          className="w-full rounded-2xl border border-stone-300 bg-white py-3 text-sm font-semibold text-stone-700 hover:bg-stone-100"
        >
          {t("showMore", { n: Math.min(rest, PAGE), rest })}
        </button>
      )}
    </div>
  );
}

export default function RecipeFeed({
  result, byId, filters, onFiltersChange, hasSelection, view, onViewChange, collection,
  recentCount, onClearRecent, onCook, favorites, onToggleFavorite, shoppingIds, onAddMissing,
  budget, onBudgetChange, budgetResult, diets, onDietsChange, allRecipes, weekMenu,
  holiday, onHolidayChange, kidsAge, onKidsAgeChange, kbjuPanel,
}: Props) {
  const [dietInfo, setDietInfo] = useState(false);
  const [customBudget, setCustomBudget] = useState("");
  const { t, cuisine: cuisineName, locale, title } = useI18n();
  const actions: CardActions = { onCook, favorites, onToggleFavorite, shoppingIds, onAddMissing };
  const setTime = (x: 15 | 30) => onFiltersChange({ ...filters, maxTime: filters.maxTime === x ? null : x });
  const empty = result.ready.length === 0 && result.almost.length === 0;
  const resetKey = `${result.ready.length}:${result.almost.length}:${filters.maxTime}:${filters.onlyFull}:${view}`;
  const activeCuisine = CUISINES.find((c) => c.id === view);
  const pick = (v: View) => onViewChange(view === v ? null : v);

  let groupTitle = "";
  let emptyText = t("noneWithFilters");
  if (activeCuisine) groupTitle = `${activeCuisine.flag} ${t("topOf", { name: cuisineName(activeCuisine.id) })}`;
  if (view === "fav") { groupTitle = `♥ ${t("favorites")}`; emptyText = t("favEmpty"); }
  if (view === "recent") { groupTitle = `🕘 ${t("recent")}`; emptyText = t("recentEmpty"); }
  const hol = HOLIDAYS.find((h) => h.id === holiday) ?? HOLIDAYS[0];
  if (view === "holiday") groupTitle = `${hol.icon} ${t(`hol_${hol.id}`)}`;
  if (view === "quick") groupTitle = `⚡ ${t("quick")}`;
  if (view === "kids") groupTitle = `🧒 ${t("kids")} · ${t(kidsAge === 1 ? "kidsAge1" : "kidsAge3")}`;
  let groupNote: string | undefined;
  if (activeCuisine) groupNote = hasSelection ? t("cuisineNoteSel") : t("cuisineNoteEmpty");
  if (view === "holiday") groupNote = t(`holNote_${hol.id}`);
  if (view === "quick") groupNote = t("quickNote");

  return (
    <div className="space-y-5">
      <div>
        <h2 id="results-title" className="text-xl font-bold">{t("recipes")}</h2>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <ViewButton on={view === "fav"} onClick={() => pick("fav")} icon="♥" label={t("favorites")} count={favorites.length} activeCls="border-rose-500 bg-rose-500" />
          <ViewButton on={view === "recent"} onClick={() => pick("recent")} icon="🕘" label={t("recent")} count={recentCount} activeCls="border-violet-600 bg-violet-600" />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <ViewButton on={view === "budget"} onClick={() => pick("budget")} icon="💰" label={t("budget")} activeCls="border-amber-500 bg-amber-500" />
          <ViewButton on={view === "week"} onClick={() => pick("week")} icon="📅" label={t("week")} activeCls="border-teal-600 bg-teal-600" />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <ViewButton on={view === "holiday"} onClick={() => pick("holiday")} icon="🎉" label={t("holidays")} activeCls="border-fuchsia-600 bg-fuchsia-600" />
          <ViewButton on={view === "quick"} onClick={() => pick("quick")} icon="⚡" label={t("quick")} activeCls="border-orange-500 bg-orange-500" />
          <ViewButton on={view === "kids"} onClick={() => pick("kids")} icon="🧒" label={t("kids")} activeCls="border-pink-500 bg-pink-500" />
          <ViewButton on={view === "kbju"} onClick={() => pick("kbju")} icon="⚖️" label={t("kbju")} activeCls="border-indigo-600 bg-indigo-600" />
        </div>

        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-stone-500">{t("topByCuisine")}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CUISINES.map((c) => (
            <ViewButton key={c.id} on={view === c.id} onClick={() => pick(c.id)} icon={c.flag} label={cuisineName(c.id)} activeCls="border-sky-600 bg-sky-600" />
          ))}
        </div>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={filters.maxTime === 15} onClick={() => setTime(15)}>{t("upTo15")}</Chip>
          <Chip active={filters.maxTime === 30} onClick={() => setTime(30)}>{t("upTo30")}</Chip>
          <Chip active={filters.onlyFull} onClick={() => onFiltersChange({ ...filters, onlyFull: !filters.onlyFull })}>
            {t("only100")}
          </Chip>
        </div>
        <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("dietsLabel")}>
          {DIETS.map((d) => (
            <Chip key={d} active={diets.includes(d)} onClick={() => onDietsChange(diets.includes(d) ? diets.filter((x) => x !== d) : [...diets, d])}>
              {t(DIET_KEYS[d])}
            </Chip>
          ))}
          <button type="button" onClick={() => setDietInfo((v) => !v)} aria-expanded={dietInfo} aria-label="?" className="grid size-9 shrink-0 place-items-center rounded-full border border-stone-300 bg-white text-sm font-bold text-stone-500">
            ?
          </button>
        </div>
        {dietInfo && <p className="mt-1 rounded-2xl bg-stone-100 px-3 py-2 text-xs leading-relaxed text-stone-600">{t("dietsNote")}</p>}
      </div>

      {view === "week" && weekMenu}
      {view === "kbju" && kbjuPanel}

      {view === "holiday" && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("holidays")}>
          {HOLIDAYS.map((h) => (
            <Chip key={h.id} active={holiday === h.id} onClick={() => onHolidayChange(h.id)}>{h.icon} {t(`hol_${h.id}`)}</Chip>
          ))}
        </div>
      )}

      {view === "kids" && (
        <div className="space-y-2">
          <div className="flex gap-2" role="group" aria-label={t("kids")}>
            {([1, 3] as const).map((a) => (
              <Chip key={a} active={kidsAge === a} onClick={() => onKidsAgeChange(a)}>{t(a === 1 ? "kidsAge1" : "kidsAge3")}</Chip>
            ))}
          </div>
          <p className="rounded-2xl bg-pink-50 px-3 py-2 text-xs leading-relaxed text-pink-900">{t("kidsNote")}</p>
        </div>
      )}

      {!view && (() => {
        const withPhoto = allRecipes.filter((r) => (photoIds as string[]).includes(r.id));
        if (!withPhoto.length) return null;
        const r = dishOfDay(withPhoto);
        const cost = costLabel(estimateCost(r, basicsOf(byId)), t);
        const open = () => {
          const m = scoreRecipe(r, new Set(), basicsOf(byId));
          const fromFeed = [...result.ready, ...result.almost].find((x) => x.recipe.id === r.id);
          onCook(fromFeed ?? { ...m, group: m.missing.length === 0 ? "ready" : "almost" });
        };
        return (
          <div className="overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white shadow-sm">
            <div className="flex items-center gap-3 p-3">
              <button type="button" onClick={open} className="shrink-0"><DishCover recipe={r} byId={byId} size="thumb" /></button>
              <button type="button" onClick={open} className="min-w-0 flex-1 text-left">
                <span className="block text-xs font-bold uppercase tracking-wide text-amber-700">{t("dishOfDay")}</span>
                <span className="block truncate text-base font-bold">{title(r)}</span>
                <span className="block text-xs text-stone-500">⏱ {r.prep_time_minutes} {t("min")}{cost ? ` · 💰 ${cost}` : ""}</span>
              </button>
              <ShareButton recipe={r} byId={byId} compact className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-lg shadow-sm ring-1 ring-stone-200" />
            </div>
          </div>
        );
      })()}

      {view === "budget" && budgetResult && (() => {
        const costMap = new Map([...budgetResult.fits, ...budgetResult.maybe].map((p) => [p.item.recipe.id, p.cost]));
        const extra = (m: RecipeMatch) => t("budgetSpend", {
          cost: (budgetResult.maybe.some((p) => p.item === m) ? t("costFrom", { sum: formatTenge(costMap.get(m.recipe.id) ?? 0) }) : t("costApprox", { sum: formatTenge(costMap.get(m.recipe.id) ?? 0) })),
          n: m.recipe.servings,
        });
        return (
          <>
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4">
              <h3 className="text-lg font-bold text-amber-900">💰 {t("budgetTitle", { sum: formatTenge(budget) })}</h3>
              <p className="mt-1 text-sm text-amber-900/70">{t("budgetHint")}</p>
              <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
                {BUDGETS.map((b) => (
                  <Chip key={b} active={budget === b} onClick={() => { onBudgetChange(b); setCustomBudget(""); }}>{formatTenge(b)}</Chip>
                ))}
              </div>
              <form
                className="mt-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = parseInt(customBudget.replace(/\D/g, ""), 10);
                  if (n > 0) onBudgetChange(n);
                }}
              >
                <input
                  inputMode="numeric"
                  value={customBudget}
                  onChange={(e) => setCustomBudget(e.target.value)}
                  placeholder={t("budgetCustom")}
                  aria-label={t("budgetCustom")}
                  className="min-w-0 flex-1 rounded-2xl border border-amber-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-4 focus:ring-amber-500/20"
                />
                <button type="submit" className="rounded-2xl bg-amber-500 px-4 font-semibold text-white hover:bg-amber-600">OK</button>
              </form>
            </div>
            <Group title={`✅ ${t("budgetFits")}`} tone="ready" showMatch={hasSelection} items={budgetResult.fits.map((p) => p.item)} byId={byId} resetKey={`${resetKey}:${budget}`} actions={actions} extra={extra} />
            <Group title={`❔ ${t("budgetMaybe")}`} tone="almost" showMatch={hasSelection} items={budgetResult.maybe.map((p) => p.item)} byId={byId} resetKey={`${resetKey}:${budget}`} actions={actions} extra={extra} />
            {budgetResult.fits.length + budgetResult.maybe.length === 0 && (
              <p className="rounded-3xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">{t("budgetNone")}</p>
            )}
            <button type="button" onClick={() => onViewChange(null)} className="w-full rounded-2xl py-3 text-sm font-semibold text-sky-700 hover:bg-sky-50">
              {t("backToAll")}
            </button>
          </>
        );
      })()}

      {collection && (
        <>
          <Group
            title={groupTitle}
            tone="cuisine"
            showMatch={hasSelection}
            note={groupNote}
            items={collection}
            byId={byId}
            resetKey={resetKey}
            actions={actions}
          />
          {collection.length === 0 && (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
              {groupTitle && <p className="mb-1 text-base font-bold text-stone-800">{groupTitle}</p>}
              {emptyText}
            </div>
          )}
          {view === "recent" && recentCount > 0 && (
            <button type="button" onClick={onClearRecent} className="w-full rounded-2xl py-2 text-sm font-medium text-stone-500 hover:bg-stone-100">
              🗑 {t("clearRecent")}
            </button>
          )}
          <button
            type="button"
            onClick={() => onViewChange(null)}
            className="w-full rounded-2xl py-3 text-sm font-semibold text-sky-700 hover:bg-sky-50"
          >
            {t("backToAll")}
          </button>
        </>
      )}

      {!view && !hasSelection && (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <div className="text-5xl" aria-hidden>🥕🥚🧀</div>
          <p className="mt-3 font-semibold">{t("emptyTitle")}</p>
          <p className="mt-1 text-sm text-stone-500">{t("emptyHint")}</p>
        </div>
      )}

      {!view && hasSelection && empty && (
        <div className="rounded-3xl bg-white p-8 text-center">
          <div className="text-5xl" aria-hidden>🤷</div>
          <p className="mt-3 font-semibold">{t("noMatchTitle")}</p>
          <p className="mt-1 text-sm text-stone-500">{t("noMatchHint")}</p>
        </div>
      )}

      {!view && <Group title={t("groupReady")} tone="ready" items={result.ready} byId={byId} resetKey={resetKey} actions={actions} />}
      {!view && <Group title={t("groupAlmost")} tone="almost" items={result.almost} byId={byId} resetKey={resetKey} actions={actions} />}

      <p className="px-1 text-xs leading-relaxed text-stone-400">💰 {t("priceNote", { date: formatPriceDate(PRICES.date, locale) })}</p>
    </div>
  );
}
