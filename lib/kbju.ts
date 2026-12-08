// Дневная норма КБЖУ и дневник «что я съел сегодня».
// Норма — по формуле Миффлина — Сан Жеора с поправкой на активность и цель.
// Это ориентир для здорового взрослого, а не назначение врача.

import type { Recipe } from "./types";
import type { Macros } from "./nutrition";

export type { Macros };

export type Sex = "m" | "f";
export type Goal = "lose" | "keep" | "gain";
export const ACTIVITY = [1.2, 1.375, 1.55, 1.725] as const;
export type Activity = (typeof ACTIVITY)[number];

export interface Profile {
  sex: Sex;
  age: number;
  height: number;
  weight: number;
  activity: Activity;
  goal: Goal;
}

export const DEFAULT_PROFILE: Profile = { sex: "f", age: 30, height: 165, weight: 65, activity: 1.375, goal: "keep" };

export function isProfile(v: unknown): v is Profile {
  const p = v as Profile;
  return !!p && (p.sex === "m" || p.sex === "f") && ["lose", "keep", "gain"].includes(p.goal) &&
    (ACTIVITY as readonly number[]).includes(p.activity) &&
    [p.age, p.height, p.weight].every((n) => typeof n === "number" && n > 0);
}

/** Базовый обмен, ккал (Миффлин — Сан Жеор). */
export const bmr = (p: Profile) => 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "m" ? 5 : -161);

const GOAL_FACTOR: Record<Goal, number> = { lose: 0.85, keep: 1, gain: 1.1 };
const PROTEIN_PER_KG: Record<Goal, number> = { lose: 1.6, keep: 1.2, gain: 1.8 };

/** Дневная цель: калории и граммы белков, жиров, углеводов. */
export function dailyTarget(p: Profile): Macros {
  const floor = p.sex === "m" ? 1500 : 1200;
  const kcal = Math.round(Math.max(floor, bmr(p) * p.activity * GOAL_FACTOR[p.goal]) / 10) * 10;
  const protein = Math.round(p.weight * PROTEIN_PER_KG[p.goal]);
  const fat = Math.round(Math.max(p.weight * 0.8, (kcal * 0.3) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs };
}

export interface LogItem {
  id: string;
  servings: number;
}

export interface DayLog {
  date: string;
  items: LogItem[];
}

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function isDayLog(v: unknown): v is DayLog {
  const l = v as DayLog;
  return !!l && typeof l.date === "string" && Array.isArray(l.items) &&
    l.items.every((i) => typeof i?.id === "string" && typeof i.servings === "number");
}

/** Дневник на сегодня: вчерашние записи сами обнуляются. */
export const forToday = (log: DayLog, today = todayKey()): DayLog => (log.date === today ? log : { date: today, items: [] });

export function addToLog(log: DayLog, id: string, servings = 1, today = todayKey()): DayLog {
  const cur = forToday(log, today);
  return { date: today, items: [...cur.items, { id, servings }] };
}

export const macrosOf = (r: Recipe): Macros => ({ kcal: r.calories, protein: r.protein ?? 0, fat: r.fat ?? 0, carbs: r.carbs ?? 0 });

export function sumLog(log: DayLog, recipeById: Map<string, Recipe>): Macros {
  const total: Macros = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  for (const it of log.items) {
    const r = recipeById.get(it.id);
    if (!r) continue;
    const m = macrosOf(r);
    total.kcal += m.kcal * it.servings;
    total.protein += m.protein * it.servings;
    total.fat += m.fat * it.servings;
    total.carbs += m.carbs * it.servings;
  }
  return { kcal: Math.round(total.kcal), protein: Math.round(total.protein), fat: Math.round(total.fat), carbs: Math.round(total.carbs) };
}
