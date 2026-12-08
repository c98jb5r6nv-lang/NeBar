"use client";

import { useEffect, useState } from "react";
import { CUISINES, type CuisineId, type Ingredient } from "@/lib/types";
import type { MatchResult, RecipeMatch } from "@/lib/matcher";
import { useI18n } from "@/lib/i18n";
import RecipeCard, { type CardActions } from "./RecipeCard";
import { formatPriceDate, PRICES } from "@/lib/prices";

export interface Filters {
  maxTime: 15 | 30 | null;
  onlyFull: boolean;
}

/** Что показываем вместо обычной выдачи: кухню, избранное или историю. */
export type View = CuisineId | "fav" | "recent" | null;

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

function Group({ title, tone, note, showMatch = true, items, byId, resetKey, actions }: {
  title: string; tone: "ready" | "almost" | "cuisine"; note?: string; showMatch?: boolean; items: RecipeMatch[];
  byId: Map<string, Ingredient>; resetKey: string; actions: CardActions;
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
          <RecipeCard key={m.recipe.id} match={m} byId={byId} showMatch={showMatch} {...actions} />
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
}: Props) {
  const { t, cuisine: cuisineName, locale } = useI18n();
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

  return (
    <div className="space-y-5">
      <div>
        <h2 id="results-title" className="text-xl font-bold">{t("recipes")}</h2>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <ViewButton on={view === "fav"} onClick={() => pick("fav")} icon="♥" label={t("favorites")} count={favorites.length} activeCls="border-rose-500 bg-rose-500" />
          <ViewButton on={view === "recent"} onClick={() => pick("recent")} icon="🕘" label={t("recent")} count={recentCount} activeCls="border-violet-600 bg-violet-600" />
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
      </div>

      {collection && (
        <>
          <Group
            title={groupTitle}
            tone="cuisine"
            showMatch={hasSelection}
            note={activeCuisine ? (hasSelection ? t("cuisineNoteSel") : t("cuisineNoteEmpty")) : undefined}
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

      {!collection && !hasSelection && (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <div className="text-5xl" aria-hidden>🥕🥚🧀</div>
          <p className="mt-3 font-semibold">{t("emptyTitle")}</p>
          <p className="mt-1 text-sm text-stone-500">{t("emptyHint")}</p>
        </div>
      )}

      {!collection && hasSelection && empty && (
        <div className="rounded-3xl bg-white p-8 text-center">
          <div className="text-5xl" aria-hidden>🤷</div>
          <p className="mt-3 font-semibold">{t("noMatchTitle")}</p>
          <p className="mt-1 text-sm text-stone-500">{t("noMatchHint")}</p>
        </div>
      )}

      {!collection && <Group title={t("groupReady")} tone="ready" items={result.ready} byId={byId} resetKey={resetKey} actions={actions} />}
      {!collection && <Group title={t("groupAlmost")} tone="almost" items={result.almost} byId={byId} resetKey={resetKey} actions={actions} />}

      <p className="px-1 text-xs leading-relaxed text-stone-400">💰 {t("priceNote", { date: formatPriceDate(PRICES.date, locale) })}</p>
    </div>
  );
}
