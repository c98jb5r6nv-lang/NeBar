"use client";

import { useEffect, useRef, useState } from "react";
import type { Ingredient } from "@/lib/types";
import { parseStepTimer, type RecipeMatch } from "@/lib/matcher";
import { scaleAmount } from "@/lib/amount";
import { useI18n } from "@/lib/i18n";
import { basicsOf, costLabel, estimateCost, formatPriceDate, PRICES } from "@/lib/prices";
import StepTimer from "./StepTimer";
import DishCover from "./DishCover";
import ShareButton from "./ShareButton";
import VideoLinks from "./VideoLinks";
import { MacroLine } from "./KbjuPanel";
import CookedPanel from "./CookedPanel";
import StoryButton from "./StoryButton";
import { substitutesFor } from "@/lib/kitchen";

interface Props {
  match: RecipeMatch;
  byId: Map<string, Ingredient>;
  onClose: () => void;
  favorite: boolean;
  onToggleFavorite: () => void;
  /** Все недостающие продукты уже в списке покупок. */
  inShopping: boolean;
  onAddMissing: () => void;
  /** Записать съеденные порции в дневник КБЖУ. */
  onAte: (servings: number) => void;
  rating: number;
  onRate: (n: number) => void;
  cookedTimes: number[];
  onCooked: (ts: number) => void;
  /** Открыто через «Мне повезёт»: можно попросить другое блюдо. */
  onLuckyAgain?: () => void;
  /** Что есть дома (холодильник + морозилка): для подсказок замен. */
  have: ReadonlySet<string>;
}

export default function CookingMode({ match, byId, onClose, favorite, onToggleFavorite, inShopping, onAddMissing, onAte, rating, onRate, cookedTimes, onCooked, onLuckyAgain, have }: Props) {
  const { recipe } = match;
  const { t, ing, title, amount: localAmount, locale, steps: localSteps } = useI18n();
  const shownSteps = localSteps(recipe);
  const [servings, setServings] = useState(recipe.servings);
  const factor = servings / recipe.servings;
  const missingRequired = match.missing.length;
  const cost = costLabel(estimateCost(recipe, basicsOf(byId), { factor }), t);
  // Изначально отмечено то, что уже есть в холодильнике.
  const [checked, setChecked] = useState<Set<string>>(
    () => new Set(match.ingredients.filter((i) => i.have).map((i) => i.ingredient_id)),
  );
  const [ateCount, setAteCount] = useState(0);
  const [awake, setAwake] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Фокус в окно рецепта: с клавиатуры сразу можно листать Tab-ом или закрыть Esc.
  useEffect(() => closeRef.current?.focus({ preventScroll: true }), []);
  const eat = () => { onAte(1); setAteCount((n) => n + 1); };
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());

  // Блокируем прокрутку фона, закрытие по Esc и просим экран не гаснуть.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);

    // Экран не гаснет, пока открыт режим готовки. После сворачивания браузер снимает
    // блокировку сам, поэтому при возвращении на вкладку просим её снова.
    let lock: { release: () => Promise<void> } | null = null;
    let closed = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void>; addEventListener?: (e: "release", f: () => void) => void }> } };
    const acquire = () => {
      if (!nav.wakeLock || document.visibilityState !== "visible") return;
      nav.wakeLock.request("screen").then((l) => {
        if (closed) { l.release().catch(() => {}); return; }
        lock = l;
        setAwake(true);
        l.addEventListener?.("release", () => setAwake(false));
      }).catch(() => setAwake(false));
    };
    acquire();
    const onVis = () => document.visibilityState === "visible" && acquire();
    document.addEventListener("visibilitychange", onVis);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      closed = true;
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, [onClose]);

  const toggle = <T,>(set: Set<T>, v: T) => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    return next;
  };

  const currentStep = recipe.steps.findIndex((_, i) => !doneSteps.has(i));

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="cook-title" className="fixed inset-0 z-50 flex justify-center bg-black/50 sm:p-6">
      <div className="flex h-full w-full max-w-2xl lg:max-w-6xl flex-col overflow-hidden bg-white sm:rounded-3xl">
        <div className="flex items-start gap-2 border-b border-stone-200 px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">{t("cookingNow")}</p>
            <h2 id="cook-title" className="text-2xl font-bold leading-tight">{title(recipe)}</h2>
            <p className="mt-1 text-base text-stone-500">
              ⏱ {recipe.prep_time_minutes} {t("min")} · 🔥 {recipe.calories} {t("kcal")}
            </p>
          </div>
          <ShareButton recipe={recipe} byId={byId} compact className="grid size-11 shrink-0 place-items-center rounded-full bg-stone-100 text-xl hover:bg-stone-200" />
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={favorite}
            aria-label={favorite ? t("favRemove") : t("favAdd")}
            className={`grid size-11 shrink-0 place-items-center rounded-full text-xl ${favorite ? "bg-rose-500 text-white" : "bg-stone-100 hover:bg-stone-200"}`}
          >
            {favorite ? "♥" : "♡"}
          </button>
          <button
            type="button"
            ref={closeRef}
            onClick={onClose}
            aria-label={t("close")}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-stone-100 text-xl hover:bg-stone-200"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:overflow-hidden">
          {/* Компьютер: слева фото и ингредиенты, справа шаги; колонки прокручиваются отдельно. */}
          <div className="px-5 pt-5 lg:overflow-y-auto lg:border-r lg:border-stone-200 lg:p-6">
          {awake && <p className="mb-3 rounded-2xl bg-amber-50 px-3 py-2 text-center text-sm font-medium text-amber-900">{t("wakeOn")}</p>}
          {onLuckyAgain && (
            <button type="button" onClick={onLuckyAgain} className="mb-3 w-full rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 text-base font-semibold text-white">
              {t("luckyAgain")}
            </button>
          )}
          <DishCover recipe={recipe} byId={byId} size="hero" />
          <div className="mt-4"><VideoLinks recipe={recipe} big /></div>
          <div className="mt-3"><StoryButton recipe={recipe} byId={byId} /></div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold">{t("ingredients")}</h3>
            <div className="flex items-center gap-1 rounded-2xl bg-stone-100 p-1" role="group" aria-label={t("servings")}>
              <button type="button" onClick={() => setServings((s) => Math.max(1, s - 1))} disabled={servings <= 1} aria-label={t("less")} className="grid size-10 place-items-center rounded-xl bg-white text-xl font-bold shadow-sm disabled:opacity-40">−</button>
              <span className="min-w-24 text-center text-base font-semibold tabular-nums" aria-live="polite">🍽 {servings} {t("servingsShort")}</span>
              <button type="button" onClick={() => setServings((s) => Math.min(8, s + 1))} disabled={servings >= 8} aria-label={t("more")} className="grid size-10 place-items-center rounded-xl bg-white text-xl font-bold shadow-sm disabled:opacity-40">+</button>
            </div>
          </div>
          {cost && (
            <p className="mt-2 text-base text-stone-600">
              💰 {t("costFor", { cost, n: servings })}
              <span className="block text-xs text-stone-400">{t("priceNote", { date: formatPriceDate(PRICES.date, locale) })}</span>
            </p>
          )}
          <MacroLine recipe={recipe} t={t} />
          <button
            type="button"
            onClick={eat}
            className="mt-2 w-full rounded-2xl bg-indigo-50 py-3 text-base font-semibold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-100"
          >
            {ateCount > 0 ? `${t("ateAdded")} ×${ateCount}` : t("ateServing")}
          </button>
          <ul className="mt-3 divide-y divide-stone-100">
            {match.ingredients.map((i) => {
              const ingr = byId.get(i.ingredient_id);
              const on = checked.has(i.ingredient_id);
              const missing = !i.have && !i.is_optional;
              return (
                <li key={i.ingredient_id}>
                  <label className="flex cursor-pointer items-center gap-4 py-3">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => setChecked((s) => toggle(s, i.ingredient_id))}
                      className="size-7 shrink-0 accent-emerald-600"
                    />
                    <span className={`flex-1 text-xl ${on ? "text-stone-400 line-through" : ""}`}>
                      {ingr?.icon} {ing(ingr, i.ingredient_id)}
                      {i.is_optional && <span className="text-base text-stone-400"> {t("optionalMark")}</span>}
                      {missing && !on && (
                        <span className="ml-2 rounded-md bg-red-100 px-1.5 py-0.5 align-middle text-sm font-semibold text-red-700">{t("no")}</span>
                      )}
                    </span>
                    <span className="max-w-[45%] text-right text-lg text-stone-500">{localAmount(scaleAmount(i.amount, factor))}</span>
                  </label>
                  {!i.have && !on && substitutesFor(i.ingredient_id, have).length > 0 && (
                    <p className="-mt-1 pb-3 pl-11 text-sm text-stone-500">
                      {t("subsShort", {
                        list: substitutesFor(i.ingredient_id, have)
                          .map((x) => `${ing(byId.get(x.id), x.id).toLowerCase()}${x.have ? ` (✓ ${t("subsHave")})` : ""}`)
                          .join(", "),
                      })}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          {missingRequired > 0 && (
            <button
              type="button"
              onClick={onAddMissing}
              disabled={inShopping}
              className="mt-3 w-full rounded-2xl bg-amber-100 py-3 text-base font-semibold text-amber-900 hover:bg-amber-200 disabled:bg-amber-50 disabled:text-amber-700"
            >
              {inShopping ? t("addedMissing") : t("addMissing")}
            </button>
          )}

          </div>
          <div className="px-5 pb-5 lg:overflow-y-auto lg:p-6">
          <h3 className="mt-8 text-xl font-bold lg:mt-0">{t("steps")}</h3>
          {t("stepsRuNote") && <p className="mt-1 text-sm text-stone-400">{t("stepsRuNote")}</p>}
          {recipe.steps.some((st) => parseStepTimer(st)) && <p className="mt-1 text-xs leading-relaxed text-stone-400">⏰ {t("timerBgNote")}</p>}
          <ol className="mt-3 space-y-3">
            {recipe.steps.map((step, idx) => {
              const timer = parseStepTimer(step);
              const done = doneSteps.has(idx);
              const current = idx === currentStep;
              return (
                <li
                  key={idx}
                  className={`rounded-2xl border-2 p-4 transition ${
                    current ? "border-emerald-500 bg-emerald-50/50" : done ? "border-transparent bg-stone-50 opacity-60" : "border-stone-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setDoneSteps((s) => toggle(s, idx))}
                    className="flex w-full items-start gap-4 text-left"
                    aria-pressed={done}
                  >
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-full text-lg font-bold ${
                        done ? "bg-emerald-600 text-white" : current ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {done ? "✓" : idx + 1}
                    </span>
                    <span className={`pt-1 text-xl leading-relaxed ${done ? "line-through" : ""}`}>{shownSteps[idx]}</span>
                  </button>
                  {timer && !done && <StepTimer seconds={timer} label={title(recipe)} />}
                </li>
              );
            })}
          </ol>

          {currentStep === -1 && (
            <div className="mt-6 rounded-3xl bg-emerald-600 p-6 text-center text-white">
              <div className="text-5xl" aria-hidden>🎉</div>
              <p className="mt-2 text-2xl font-bold">{t("enjoy")}</p>
              <button type="button" onClick={eat} className="mt-4 rounded-2xl bg-white/20 px-5 py-3 text-base font-semibold hover:bg-white/30">
                {ateCount > 0 ? `${t("ateAdded")} ×${ateCount}` : t("ateServing")}
              </button>
            </div>
          )}

          <CookedPanel recipeId={recipe.id} rating={rating} onRate={onRate} cookedTimes={cookedTimes} onCooked={onCooked} />
        </div>
          </div>
      </div>
    </div>
  );
}
