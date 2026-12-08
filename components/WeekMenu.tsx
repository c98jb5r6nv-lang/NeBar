"use client";

import { useEffect, useMemo, useState } from "react";
import type { Ingredient, Recipe } from "@/lib/types";
import type { RecipeMatch } from "@/lib/matcher";
import { scoreRecipe } from "@/lib/matcher";
import { useI18n } from "@/lib/i18n";
import { formatTenge, PRICES } from "@/lib/prices";
import { usePersistent } from "@/lib/usePersistent";
import { dishCost, planWeek, swapDay, weekSeed, weekShopping, type WeekDish } from "@/lib/week";
import { formatQty } from "@/lib/amount";
import DishCover from "./DishCover";

const BUDGETS = [10000, 15000, 20000, 30000];

interface Saved {
  budget: number;
  seed: number;
  ids: string[] | null;
}
const isSaved = (v: unknown): v is Saved =>
  !!v && typeof (v as Saved).budget === "number" && typeof (v as Saved).seed === "number" &&
  ((v as Saved).ids === null || Array.isArray((v as Saved).ids));

interface Props {
  recipes: Recipe[];
  byId: Map<string, Ingredient>;
  selected: string[];
  basicIds: ReadonlySet<string>;
  onCook: (m: RecipeMatch) => void;
  onAddToShopping: (items: { ids: string[]; recipeId: string }[]) => void;
}

export default function WeekMenu({ recipes, byId, selected, basicIds, onCook, onAddToShopping }: Props) {
  const { t, title, ing } = useI18n();
  const [saved, setSaved] = usePersistent<Saved>("nebar:week:v1", { budget: 15000, seed: weekSeed(), ids: null }, isSaved);
  const [custom, setCustom] = useState("");
  const [added, setAdded] = useState(false);
  const have = useMemo(() => new Set(selected), [selected]);
  const recipeById = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);

  // Сохранённое меню пересчитываем по текущему холодильнику; если его нет — собираем новое.
  const menu: WeekDish[] | null = useMemo(() => {
    const fromSaved = saved.ids?.map((id) => recipeById.get(id)).filter((r): r is Recipe => !!r);
    if (fromSaved && fromSaved.length === 7) return fromSaved.map((r) => dishCost(r, basicIds, have));
    return planWeek(recipes, saved.budget, basicIds, have, saved.seed);
  }, [saved, recipes, recipeById, basicIds, have]);

  const total = menu?.reduce((s, d) => s + d.cost, 0) ?? 0;
  const partial = menu?.some((d) => d.partial) ?? false;
  const shopping = useMemo(() => (menu ? weekShopping(menu, basicIds, have) : []), [menu, basicIds, have]);
  const days = t("weekDays").split(",");

  const setBudget = (b: number) => {
    setSaved({ budget: b, seed: saved.seed, ids: null });
    setAdded(false);
  };
  const regenerate = () => {
    setSaved({ budget: saved.budget, seed: saved.seed + 1, ids: null });
    setAdded(false);
  };
  const swap = (i: number) => {
    if (!menu) return;
    const next = swapDay(menu, i, recipes, saved.budget, basicIds, have, saved.seed * 31 + i + Date.now() % 1000);
    setSaved({ ...saved, ids: next.map((d) => d.recipe.id) });
    setAdded(false);
  };
  const cook = (r: Recipe) => {
    const s = scoreRecipe(r, have, basicIds);
    onCook({ ...s, group: s.missing.length === 0 ? "ready" : "almost" });
  };
  const addAll = () => {
    if (!menu) return;
    onAddToShopping(menu.map((d) => ({
      recipeId: d.recipe.id,
      ids: d.recipe.ingredients_list.filter((i) => !i.is_optional && !basicIds.has(i.ingredient_id) && !have.has(i.ingredient_id)).map((i) => i.ingredient_id),
    })));
    setAdded(true);
  };

  // Если меню ещё не сохранено, запоминаем его, чтобы оно не менялось при перезагрузке.
  useEffect(() => {
    if (menu && !saved.ids) setSaved((s) => (s.ids ? s : { ...s, ids: menu.map((d) => d.recipe.id) }));
  }, [menu, saved.ids, setSaved]);

  const qty = (n: (typeof shopping)[number]) => {
    const liquid = PRICES.items[n.id]?.per === "l";
    if (n.grams) return n.grams >= 1000 ? `${formatQty(n.grams / 1000)} ${liquid ? t("unitL") : t("unitKg")}` : `${formatQty(n.grams)} ${liquid ? t("unitMl") : t("unitG")}`;
    if (n.pcs) return `${formatQty(n.pcs)} ${t("unitPcs")}`;
    return "";
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-teal-200 bg-teal-50 p-4">
        <h3 className="text-lg font-bold text-teal-900">📅 {t("weekTitle", { sum: formatTenge(saved.budget) })}</h3>
        <p className="mt-1 text-sm text-teal-900/70">{t("weekHint")}</p>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          {BUDGETS.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={saved.budget === b}
              onClick={() => setBudget(b)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition active:scale-95 ${
                saved.budget === b ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700"
              }`}
            >
              {formatTenge(b)}
            </button>
          ))}
        </div>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const n = parseInt(custom.replace(/\D/g, ""), 10);
            if (n > 0) setBudget(n);
          }}
        >
          <input
            inputMode="numeric"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={t("budgetCustom")}
            aria-label={t("budgetCustom")}
            className="min-w-0 flex-1 rounded-2xl border border-teal-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-4 focus:ring-teal-500/20"
          />
          <button type="submit" className="rounded-2xl bg-teal-600 px-4 font-semibold text-white hover:bg-teal-700">OK</button>
        </form>
      </div>

      {!menu && <p className="rounded-3xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">{t("weekImpossible")}</p>}

      {menu && (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-base font-bold">
              {t("weekTotal", { cost: (partial ? t("costFrom", { sum: formatTenge(total) }) : t("costApprox", { sum: formatTenge(total) })) })}
            </p>
            <button type="button" onClick={regenerate} className="shrink-0 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-stone-100">
              {t("weekNew")}
            </button>
          </div>
          <ol className="space-y-2">
            {menu.map((d, i) => (
              <li key={d.recipe.id} className="flex items-center gap-3 overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 pr-3">
                <span className="w-9 shrink-0 text-center text-sm font-bold text-teal-700">{days[i]}</span>
                <button type="button" onClick={() => cook(d.recipe)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="shrink-0"><DishCover recipe={d.recipe} byId={byId} size="thumb" /></span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{title(d.recipe)}</span>
                    <span className="block text-xs text-stone-500">
                      ⏱ {d.recipe.prep_time_minutes} {t("min")} · 💰 {d.partial ? t("costFrom", { sum: formatTenge(d.cost) }) : t("costApprox", { sum: formatTenge(d.cost) })}
                    </span>
                  </span>
                </button>
                <button type="button" onClick={() => swap(i)} aria-label={t("weekSwap")} title={t("weekSwap")} className="grid size-10 shrink-0 place-items-center rounded-full bg-stone-100 text-lg hover:bg-stone-200">
                  🔄
                </button>
              </li>
            ))}
          </ol>

          {shopping.length > 0 && (
            <div className="rounded-3xl border border-stone-200 bg-white p-4">
              <h4 className="font-bold">🛒 {t("weekShopping")}</h4>
              <ul className="mt-2 divide-y divide-stone-100 text-sm">
                {shopping.map((n) => (
                  <li key={n.id} className="flex items-center justify-between gap-3 py-2">
                    <span>{byId.get(n.id)?.icon} {ing(byId.get(n.id), n.id)} <span className="text-stone-400">{qty(n)}</span></span>
                    <span className="shrink-0 text-stone-500">{n.cost != null ? `≈ ${formatTenge(n.cost)}` : "—"}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={addAll}
                disabled={added}
                className="mt-3 w-full rounded-2xl bg-teal-600 py-3 font-semibold text-white hover:bg-teal-700 disabled:bg-teal-100 disabled:text-teal-800"
              >
                {added ? t("weekAdded") : t("weekAddAll")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
