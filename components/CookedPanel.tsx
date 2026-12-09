"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { deletePhoto, loadPhoto, photoKey, savePhoto, shrinkImage } from "@/lib/photoStore";

interface Props {
  recipeId: string;
  rating: number;
  onRate: (n: number) => void;
  cookedTimes: number[];
  onCooked: (ts: number) => void;
}

/** Оценка блюда, «Приготовлено» и свои фото. Всё хранится только на телефоне. */
export default function CookedPanel({ recipeId, rating, onRate, cookedTimes, onCooked }: Props) {
  const { t, locale } = useI18n();
  const [photos, setPhotos] = useState<{ key: string; ts: number; url: string }[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    const urls: string[] = [];
    (async () => {
      const out: { key: string; ts: number; url: string }[] = [];
      for (const ts of [...cookedTimes].reverse()) {
        const key = photoKey(recipeId, ts);
        const blob = await loadPhoto(key).catch(() => undefined);
        if (blob) {
          const url = URL.createObjectURL(blob);
          urls.push(url);
          out.push({ key, ts, url });
        }
      }
      if (alive) setPhotos(out);
    })();
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [recipeId, cookedTimes, version]);

  const markCooked = () => {
    onCooked(Date.now());
    setJustSaved(true);
  };

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    // Фото привязываем к последнему «приготовлено»; если отметки ещё нет — ставим её.
    let ts = cookedTimes[cookedTimes.length - 1];
    if (!ts || justSaved === false) {
      ts = Date.now();
      onCooked(ts);
    }
    try {
      await savePhoto(photoKey(recipeId, ts), await shrinkImage(file));
    } catch {
      /* хранилище недоступно */
    }
    setJustSaved(false);
    setVersion((v) => v + 1);
  };

  return (
    <div className="mt-6 space-y-3 rounded-3xl border border-yellow-200 bg-yellow-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{t("rateLabel")}</span>
        <div className="flex" role="radiogroup" aria-label={t("rateLabel")}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={t("rateStar", { n })}
              onClick={() => onRate(n)}
              className={`grid size-11 place-items-center text-3xl leading-none transition active:scale-90 ${n <= rating ? "text-yellow-500" : "text-stone-300"}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={markCooked} className="flex-1 rounded-2xl bg-emerald-600 px-4 py-3 text-base font-semibold text-white">
          {justSaved ? t("cookedSaved") : t("cookedBtn")}
        </button>
        <label className="flex flex-1 cursor-pointer items-center justify-center rounded-2xl bg-white px-4 py-3 text-base font-semibold text-stone-800 ring-1 ring-stone-200">
          {t("cookedPhoto")}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { addPhoto(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      {cookedTimes.length > 0 && <p className="text-sm text-stone-600">✅ {t("cookedTimes", { n: cookedTimes.length })}</p>}

      {photos.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold">{t("myPhotos")}</p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <figure key={p.key} className="relative">
                <img src={p.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
                <figcaption className="mt-0.5 text-center text-[11px] text-stone-500">{new Date(p.ts).toLocaleDateString(locale)}</figcaption>
                <button
                  type="button"
                  aria-label={t("photoDelete")}
                  onClick={async () => { await deletePhoto(p.key).catch(() => {}); setVersion((v) => v + 1); }}
                  className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/50 text-xs text-white"
                >
                  ✕
                </button>
              </figure>
            ))}
          </div>
        </div>
      )}
      <p className="text-xs text-stone-500">{t("cookedNote")}</p>
    </div>
  );
}
