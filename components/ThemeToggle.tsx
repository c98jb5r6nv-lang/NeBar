"use client";

import { useEffect } from "react";
import { usePersistent } from "@/lib/usePersistent";

export type ThemeMode = "auto" | "light" | "dark";
const MODES: ThemeMode[] = ["auto", "light", "dark"];
const ICON: Record<ThemeMode, string> = { auto: "🌗", light: "☀️", dark: "🌙" };
const isMode = (v: unknown): v is ThemeMode => MODES.includes(v as ThemeMode);

/** Включает класс .dark на <html>. Тот же код в template.html срабатывает до загрузки, без вспышки. */
export function applyTheme(mode: ThemeMode) {
  const dark = mode === "dark" || (mode === "auto" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", !!dark);
}

export default function ThemeToggle({ label }: { label: (k: `theme_${ThemeMode}`) => string }) {
  const [mode, setMode] = usePersistent<ThemeMode>("nebar:theme", "auto", isMode);

  useEffect(() => {
    applyTheme(mode);
    if (mode !== "auto") return;
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const on = () => applyTheme("auto");
    mq?.addEventListener?.("change", on);
    return () => mq?.removeEventListener?.("change", on);
  }, [mode]);

  const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
  return (
    <button
      type="button"
      onClick={() => setMode(next)}
      aria-label={label(`theme_${mode}`)}
      title={label(`theme_${mode}`)}
      className="grid size-11 place-items-center rounded-full bg-white/15 text-lg transition hover:bg-white/25 active:scale-95"
    >
      {ICON[mode]}
    </button>
  );
}
