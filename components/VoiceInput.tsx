"use client";

import { useEffect, useRef, useState } from "react";
import type { Ingredient } from "@/lib/types";
import { INGREDIENT_NAME_MAPS, useI18n } from "@/lib/i18n";
import { parseSpokenIngredients } from "@/lib/voice";

// Web Speech API есть в Chrome (Android, ПК) и Safari (iPhone). Типов в TS нет, описываем минимум.
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionCtor = new () => Recognition;

const getCtor = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

interface Props {
  ingredients: Ingredient[];
  onFound: (ids: string[]) => void;
}

export default function VoiceInput({ ingredients, onFound }: Props) {
  const { t, ing, speech } = useI18n();
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "ok" | "warn" | "info" } | null>(null);
  const rec = useRef<Recognition | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = (text: string, tone: "ok" | "warn" | "info", ms = 4000) => {
    setMessage({ text, tone });
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (ms) hideTimer.current = setTimeout(() => setMessage(null), ms);
  };

  useEffect(() => () => {
    rec.current?.stop();
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  const start = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const Ctor = getCtor();
    if (!Ctor) {
      show(t("voiceUnsupported"), "warn", 6000);
      return;
    }
    const r = new Ctor();
    r.lang = speech;
    r.interimResults = false;
    r.maxAlternatives = 3;
    r.onresult = (e) => {
      // Берём все варианты распознавания: так чаще находится нужный продукт.
      const alts = Array.from(e.results[0] ?? []).map((a) => a.transcript);
      const said = alts[0] ?? "";
      const ids = Array.from(new Set(alts.flatMap((a) => parseSpokenIngredients(a, ingredients, INGREDIENT_NAME_MAPS))))
        .filter((id) => !ingredients.find((i) => i.id === id)?.is_basic);
      if (ids.length) {
        onFound(ids);
        show(t("voiceAdded", { list: ids.map((id) => ing(ingredients.find((i) => i.id === id), id)).join(", ") }), "ok");
      } else show(t("voiceNothing", { q: said }), "warn");
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") show(t("voiceDenied"), "warn", 6000);
      else if (e.error !== "aborted" && e.error !== "no-speech") show(t("voiceUnsupported"), "warn", 6000);
    };
    r.onend = () => {
      setListening(false);
      setMessage((m) => (m?.tone === "info" ? null : m));
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
      show(t("voiceListening"), "info", 0);
    } catch {
      show(t("voiceUnsupported"), "warn", 6000);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        aria-pressed={listening}
        aria-label={t("voice")}
        title={t("voice")}
        className={`grid size-[50px] shrink-0 place-items-center rounded-2xl border text-xl transition active:scale-95 ${
          listening ? "animate-pulse border-red-500 bg-red-500 text-white" : "border-stone-300 bg-white hover:bg-stone-100"
        }`}
      >
        🎤
      </button>
      {message && (
        <div
          role="status"
          className={`fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-2xl px-4 py-3 text-center text-sm font-medium shadow-lg lg:bottom-6 ${
            message.tone === "ok" ? "bg-emerald-700 text-white" : message.tone === "warn" ? "bg-stone-900 text-white" : "bg-white text-stone-800 ring-1 ring-stone-200"
          }`}
        >
          {message.tone === "info" && "🎤 "}
          {message.text}
        </div>
      )}
    </>
  );
}
