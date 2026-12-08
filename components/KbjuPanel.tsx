"use client";

import { useState } from "react";
import type { Ingredient, Recipe } from "@/lib/types";
import { scoreRecipe, type RecipeMatch } from "@/lib/matcher";
import { useI18n } from "@/lib/i18n";
import { ACTIVITY, dailyTarget, macrosOf, sumLog, type Activity, type DayLog, type Goal, type Profile } from "@/lib/kbju";
import DishCover from "./DishCover";

type T = ReturnType<typeof useI18n>["t"];

/** Строка «Б 23 · Ж 14 · У 24 г на порцию». */
export function MacroLine({ recipe, t }: { recipe: Recipe; t: T }) {
  if (recipe.protein == null) return null;
  const m = macrosOf(recipe);
  return (
    <p className="mt-2 text-base text-stone-600 tabular-nums">
      🔥 {m.kcal} {t("kcal")} · {t("pShort")} {m.protein} · {t("fShort")} {m.fat} · {t("cShort")} {m.carbs} {t("gShort")}{" "}
      <span className="text-stone-400">{t("perServing")}</span>
    </p>
  );
}

function Bar({ label, value, goal, unit, color }: { label: string; value: number; goal: number; unit: string; color: string }) {
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0;
  const over = value > goal;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className={`tabular-nums ${over ? "font-semibold text-red-700" : "text-stone-500"}`}>{value} / {goal} {unit}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-stone-200">
        <div className={`h-full rounded-full ${over ? "bg-red-500" : color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const GOALS: Goal[] = ["lose", "keep", "gain"];

interface Props {
  profile: Profile;
  hasProfile: boolean;
  onProfileChange: (p: Profile) => void;
  log: DayLog;
  onLogChange: (l: DayLog) => void;
  recipeById: Map<string, Recipe>;
  byId: Map<string, Ingredient>;
  basicIds: ReadonlySet<string>;
  selected: string[];
  onCook: (m: RecipeMatch) => void;
}

export default function KbjuPanel({ profile, hasProfile, onProfileChange, log, onLogChange, recipeById, byId, basicIds, selected, onCook }: Props) {
  const { t, title } = useI18n();
  const [editing, setEditing] = useState(!hasProfile);
  const target = dailyTarget(profile);
  const eaten = sumLog(log, recipeById);
  const left = target.kcal - eaten.kcal;
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => onProfileChange({ ...profile, [k]: v });
  const num = (k: "age" | "height" | "weight", min: number, max: number) => (
    <label className="block text-sm">
      <span className="text-stone-500">{t(k)}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={profile[k]}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (n >= min && n <= max) set(k, n);
        }}
        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base outline-none focus:ring-4 focus:ring-indigo-500/20"
      />
    </label>
  );
  const seg = <V extends string | number>(items: readonly V[], value: V, onPick: (v: V) => void, label: (v: V) => string) => (
    <div className="flex flex-wrap gap-1.5">
      {items.map((v) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={value === v}
          onClick={() => onPick(v)}
          className={`rounded-full border px-3 py-1.5 text-sm font-medium ${value === v ? "border-indigo-600 bg-indigo-600 text-white" : "border-stone-300 bg-white text-stone-700"}`}
        >
          {label(v)}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4 rounded-3xl border border-indigo-200 bg-indigo-50/60 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-indigo-900">⚖️ {t("kbjuTitle")}</h3>
          <p className="text-sm text-indigo-900/70">{t("kbjuNorm", { kcal: target.kcal })} · {t(`goal_${profile.goal}`)}</p>
        </div>
        <button type="button" onClick={() => setEditing((v) => !v)} aria-expanded={editing} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-indigo-800 ring-1 ring-indigo-200">
          ⚙️ {t("kbjuProfile")}
        </button>
      </div>

      {editing && (
        <div className="space-y-3 rounded-2xl bg-white p-3 ring-1 ring-indigo-100">
          <div>
            <p className="mb-1 text-sm text-stone-500">{t("goal")}</p>
            {seg(GOALS, profile.goal, (g) => set("goal", g), (g) => t(`goal_${g}`))}
          </div>
          {seg(["f", "m"] as const, profile.sex, (s) => set("sex", s), (s) => t(`sex_${s}`))}
          <div className="grid grid-cols-3 gap-2">
            {num("age", 14, 100)}
            {num("height", 120, 230)}
            {num("weight", 30, 250)}
          </div>
          <div>
            <p className="mb-1 text-sm text-stone-500">{t("activity")}</p>
            {seg(ACTIVITY, profile.activity, (a: Activity) => set("activity", a), (a) => t(`act_${ACTIVITY.indexOf(a) as 0 | 1 | 2 | 3}`))}
          </div>
          <button type="button" onClick={() => { onProfileChange(profile); setEditing(false); }} className="w-full rounded-2xl bg-indigo-600 py-2.5 font-semibold text-white">OK</button>
        </div>
      )}

      <div className="space-y-3 rounded-2xl bg-white p-3 ring-1 ring-indigo-100">
        <p className={`text-center text-2xl font-bold tabular-nums ${left < 0 ? "text-red-700" : "text-indigo-900"}`}>
          {left >= 0 ? t("kbjuLeft", { kcal: left }) : t("kbjuOver", { kcal: -left })}
        </p>
        <Bar label={`🔥 ${t("calories")}`} value={eaten.kcal} goal={target.kcal} unit={t("kcal")} color="bg-indigo-500" />
        <Bar label={t("protein")} value={eaten.protein} goal={target.protein} unit={t("gShort")} color="bg-emerald-500" />
        <Bar label={t("fat")} value={eaten.fat} goal={target.fat} unit={t("gShort")} color="bg-amber-500" />
        <Bar label={t("carbs")} value={eaten.carbs} goal={target.carbs} unit={t("gShort")} color="bg-sky-500" />
      </div>

      <div>
        <h4 className="font-bold">{t("kbjuEaten")}</h4>
        {log.items.length === 0 ? (
          <p className="mt-1 text-sm text-stone-500">{t("kbjuEmpty")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-indigo-100 rounded-2xl bg-white ring-1 ring-indigo-100">
            {log.items.map((it, idx) => {
              const r = recipeById.get(it.id);
              if (!r) return null;
              const m = macrosOf(r);
              const open = () => {
                const s = scoreRecipe(r, new Set(selected), basicIds);
                onCook({ ...s, group: s.missing.length === 0 ? "ready" : "almost" });
              };
              return (
                <li key={idx} className="flex items-center gap-3 p-2">
                  <button type="button" onClick={open} className="shrink-0"><DishCover recipe={r} byId={byId} size="thumb" /></button>
                  <button type="button" onClick={open} className="min-w-0 flex-1 text-left">
                    <span className="block truncate font-semibold">{title(r)}{it.servings !== 1 ? ` ×${it.servings}` : ""}</span>
                    <span className="block text-xs text-stone-500 tabular-nums">
                      {Math.round(m.kcal * it.servings)} {t("kcal")} · {t("pShort")} {Math.round(m.protein * it.servings)} · {t("fShort")} {Math.round(m.fat * it.servings)} · {t("cShort")} {Math.round(m.carbs * it.servings)}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={t("remove")}
                    onClick={() => onLogChange({ ...log, items: log.items.filter((_, i) => i !== idx) })}
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-stone-100 text-stone-500"
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {log.items.length > 0 && (
          <button type="button" onClick={() => onLogChange({ ...log, items: [] })} className="mt-2 w-full rounded-2xl py-2 text-sm font-medium text-stone-500 hover:bg-white">
            🗑 {t("kbjuClear")}
          </button>
        )}
      </div>
      <p className="text-xs leading-relaxed text-stone-500">{t("kbjuNote")}</p>
    </div>
  );
}
