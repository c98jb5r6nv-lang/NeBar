"use client";

import { CUISINES, type Ingredient } from "@/lib/types";
import type { RecipeMatch } from "@/lib/matcher";
import { useI18n } from "@/lib/i18n";
import DishCover from "./DishCover";
import ShareButton from "./ShareButton";
import VideoLinks from "./VideoLinks";
import { basicsOf, costLabel, estimateCost } from "@/lib/prices";
import { urgentUsed, type Personal } from "@/lib/personal";

/** Действия с карточкой, общие для всей выдачи. */
export interface CardActions {
  onCook: (m: RecipeMatch) => void;
  favorites: string[];
  onToggleFavorite: (recipeId: string) => void;
  /** Продукты, которые уже лежат в списке покупок (не купленные). */
  shoppingIds: ReadonlySet<string>;
  onAddMissing: (m: RecipeMatch) => void;
  /** Скоро испортится, оценки, «приготовлено». */
  personal?: Personal;
}

interface Props extends CardActions {
  match: RecipeMatch;
  byId: Map<string, Ingredient>;
  /** false — пользователь ещё ничего не отметил: не показываем «0%, не хватает всего». */
  showMatch?: boolean;
  /** Дополнительная плашка, например «потратить ≈ 900 ₸» в режиме бюджета. */
  extraBadge?: string;
}

export default function RecipeCard({
  match, byId, onCook, showMatch = true, extraBadge, favorites, onToggleFavorite, shoppingIds, onAddMissing, personal,
}: Props) {
  const { t, ing, title, country, cuisine, difficulty, desc } = useI18n();
  const { recipe, matchPercent, missing } = match;
  const name = (id: string) => ing(byId.get(id), id);
  const full = missing.length === 0;
  const fav = favorites.includes(recipe.id);
  const allInList = missing.length > 0 && missing.every((id) => shoppingIds.has(id));
  const visible = match.ingredients.filter((i) => !i.is_basic);
  const missingList = missing.slice(0, 3).map(name).join(", ").toLowerCase();
  const missingText = missing.length <= 3 ? missingList : t("andMore", { list: missingList, n: missing.length - 3 });
  const flags = (recipe.cuisines ?? []).map((c) => CUISINES.find((x) => x.id === c)).filter(Boolean);
  const originLabel = recipe.origin
    ? `🇪🇺 ${country(recipe.origin)}`
    : flags.map((f) => f!.flag).join(" ") + (flags.length === 1 ? ` ${cuisine(flags[0]!.id)}` : "");

  const basics = basicsOf(byId);
  const dishCost = costLabel(estimateCost(recipe, basics), t);
  const missingCost = full ? null : costLabel(estimateCost(recipe, basics, { only: new Set(missing) }), t);

  const required = visible.filter((i) => !i.is_optional);
  const optional = visible.filter((i) => i.is_optional);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative">
        <DishCover recipe={recipe} byId={byId} />
        <button
          type="button"
          onClick={() => onToggleFavorite(recipe.id)}
          aria-pressed={fav}
          aria-label={fav ? t("favRemove") : t("favAdd")}
          className={`absolute right-3 top-3 grid size-10 place-items-center rounded-full text-xl shadow-md backdrop-blur transition active:scale-90 ${
            fav ? "bg-rose-500 text-white" : "bg-white/85 text-stone-700 hover:bg-white"
          }`}
        >
          {fav ? "♥" : "♡"}
        </button>
        <div className="absolute right-15 top-3">
          <ShareButton recipe={recipe} byId={byId} compact />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {extraBadge && (
            <span className="rounded-full bg-amber-500 px-2.5 py-1 text-xs font-bold text-white">💰 {extraBadge}</span>
          )}
          {!showMatch ? null : full ? (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">100%</span>
          ) : (
            <>
              <span className="rounded-full bg-stone-200 px-2.5 py-1 text-xs font-bold text-stone-700">{matchPercent}%</span>
              <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                {t("missing", { list: missingText })}
              </span>
              {missingCost && (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  🛒 {t("toBuyCost", { cost: missingCost })}
                </span>
              )}
            </>
          )}
          {personal && urgentUsed(recipe, personal.urgent).length > 0 && (
            <span className="rounded-full bg-orange-500 px-2.5 py-1 text-xs font-bold text-white">
              {t("urgentBadge", { list: urgentUsed(recipe, personal.urgent).map(name).join(", ").toLowerCase().replace(/^⏳ /, "") })}
            </span>
          )}
          {personal?.ratings[recipe.id] && (
            <span className="rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-bold text-yellow-900 ring-1 ring-yellow-300">{"★".repeat(personal.ratings[recipe.id])}</span>
          )}
          {!!personal?.cooked[recipe.id]?.length && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">✅ ×{personal.cooked[recipe.id].length}</span>
          )}
          {originLabel.trim() && (
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200">{originLabel}</span>
          )}
        </div>

        <h4 className="mt-3 text-lg font-bold leading-snug">{title(recipe)}</h4>
        <p className="mt-1 line-clamp-2 text-sm text-stone-500">{desc(recipe)}</p>

        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
          <div className="flex items-center gap-1"><dt aria-label={t("time")}>⏱</dt><dd>{recipe.prep_time_minutes} {t("min")}</dd></div>
          <div className="flex items-center gap-1"><dt aria-label={t("calories")}>🔥</dt><dd>{recipe.calories} {t("kcal")}</dd></div>
          {recipe.protein != null && (
            <div className="flex items-center gap-1 tabular-nums"><dt className="sr-only">{t("kbju")}</dt><dd>{t("pShort")} {recipe.protein} · {t("fShort")} {recipe.fat} · {t("cShort")} {recipe.carbs}</dd></div>
          )}
          <div className="flex items-center gap-1"><dt aria-label={t("difficulty")}>📊</dt><dd>{difficulty(recipe.difficulty)}</dd></div>
          {dishCost && (
            <div className="flex items-center gap-1"><dt aria-label={t("cost")}>💰</dt><dd>{dishCost}</dd></div>
          )}
        </dl>

        <ul className="mt-3 flex flex-wrap gap-1.5">
          {required.map((i) => {
            const cls = !showMatch
              ? "bg-stone-50 text-stone-700 ring-stone-200"
              : i.have
                ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                : "bg-red-50 text-red-700 ring-red-200";
            return (
              <li key={i.ingredient_id} className={`rounded-lg px-2 py-1 text-xs font-medium ring-1 ${cls}`}>
                {byId.get(i.ingredient_id)?.icon} {name(i.ingredient_id)}
              </li>
            );
          })}
        </ul>
        {optional.length > 0 && (
          <p className="mt-2 text-xs leading-relaxed text-stone-400">
            {t("optional", { list: optional.map((i) => name(i.ingredient_id).toLowerCase()).join(", ") })}
          </p>
        )}

        <div className="mt-3"><VideoLinks recipe={recipe} /></div>

        <div className="min-h-4 flex-1" aria-hidden />
        <div className="mt-auto flex gap-2">
          {showMatch && !full && (
            <button
              type="button"
              onClick={() => onAddMissing(match)}
              disabled={allInList}
              className={`shrink-0 rounded-2xl px-3 py-3 text-sm font-semibold transition active:scale-[0.98] ${
                allInList ? "bg-amber-50 text-amber-700" : "bg-amber-100 text-amber-900 hover:bg-amber-200"
              }`}
            >
              {allInList ? t("inList") : t("toList")}
            </button>
          )}
          <button
            type="button"
            onClick={() => onCook(match)}
            className={`min-w-0 flex-1 rounded-2xl py-3 text-base font-semibold transition active:scale-[0.99] ${
              full || !showMatch ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-stone-900 text-white hover:bg-stone-800"
            }`}
          >
            {t("cookNow")}
          </button>
        </div>
      </div>
    </article>
  );
}
