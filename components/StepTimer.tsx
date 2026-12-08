"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

function format(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Короткий сигнал без аудиофайлов: WebAudio + вибрация. */
function ring() {
  try {
    navigator.vibrate?.([300, 150, 300, 150, 300]);
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.35, 0.7].forEach((t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.3);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch {
    /* звук недоступен — не страшно */
  }
}

export default function StepTimer({ seconds }: { seconds: number }) {
  const { t } = useI18n();
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const endAt = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    // Считаем от абсолютного времени окончания, чтобы таймер не «отставал»,
    // если вкладка уходила в фон.
    const id = setInterval(() => {
      const rest = Math.max(0, Math.round(((endAt.current ?? 0) - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) {
        setRunning(false);
        ring();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  const start = () => {
    const from = left === 0 ? seconds : left;
    setLeft(from);
    endAt.current = Date.now() + from * 1000;
    setRunning(true);
  };
  const pause = () => setRunning(false);
  const reset = () => {
    setRunning(false);
    setLeft(seconds);
  };

  const done = left === 0;
  const progress = 1 - left / seconds;

  return (
    <div
      className={`mt-3 flex items-center gap-3 rounded-2xl p-2 pl-4 ${
        done ? "bg-red-100 text-red-800" : running ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-800"
      }`}
    >
      <div className="flex-1">
        <div className="font-mono text-3xl font-bold tabular-nums" aria-live="polite">
          {done ? t("timerDone") : format(left)}
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
          <div className="h-full bg-current transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      {running ? (
        <button type="button" onClick={pause} className="rounded-xl bg-white px-4 py-3 text-lg font-semibold shadow-sm">⏸</button>
      ) : (
        <button type="button" onClick={start} className="rounded-xl bg-emerald-600 px-4 py-3 text-lg font-semibold text-white shadow-sm">
          {done ? "↻" : left < seconds ? "▶" : t("timerStart")}
        </button>
      )}
      {(left !== seconds || running) && (
        <button type="button" onClick={reset} aria-label={t("timerReset")} className="rounded-xl bg-white/70 px-3 py-3 text-lg">⟲</button>
      )}
    </div>
  );
}
