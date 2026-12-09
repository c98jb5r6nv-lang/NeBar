"use client";

import type { Recipe } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { NETWORKS, videoUrl, type Network } from "@/lib/video";

const NAME: Record<Network, string> = { youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram" };

function Icon({ net }: { net: Network }) {
  if (net === "youtube")
    return (
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
        <rect x="1.5" y="5" width="21" height="14" rx="4" fill="#FF0033" />
        <path d="M10 9v6l5.2-3z" fill="#fff" />
      </svg>
    );
  if (net === "tiktok")
    return (
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
        <path d="M14.5 3c.4 2.4 1.9 3.9 4.3 4.1v3a7 7 0 0 1-4.2-1.4v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.8 2.4V3z" fill="#25F4EE" transform="translate(-0.8 -0.6)" />
        <path d="M14.5 3c.4 2.4 1.9 3.9 4.3 4.1v3a7 7 0 0 1-4.2-1.4v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.8 2.4V3z" fill="#FE2C55" transform="translate(0.8 0.6)" />
        <path d="M14.5 3c.4 2.4 1.9 3.9 4.3 4.1v3a7 7 0 0 1-4.2-1.4v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.8 2.4V3z" fill="currentColor" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <defs>
        <linearGradient id="ig" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FEDA75" />
          <stop offset=".35" stopColor="#FA7E1E" />
          <stop offset=".6" stopColor="#D62976" />
          <stop offset="1" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#ig)" />
      <circle cx="12" cy="12" r="4.3" fill="none" stroke="#fff" strokeWidth="2" />
      <circle cx="17.3" cy="6.7" r="1.3" fill="#fff" />
    </svg>
  );
}

/** Три кнопки: найти видео с этим блюдом в YouTube, TikTok и Instagram. */
export default function VideoLinks({ recipe, big = false }: { recipe: Recipe; big?: boolean }) {
  const { t, lang } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`${big ? "text-base" : "text-xs"} font-semibold text-stone-500`}>🎬 {t("videoLabel")}</span>
      {NETWORKS.map((n) => (
        <a
          key={n}
          href={videoUrl(n, recipe, lang)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("videoOn", { net: NAME[n] })}
          title={t("videoOn", { net: NAME[n] })}
          className={`flex items-center gap-1.5 rounded-full border border-stone-200 bg-white font-medium text-stone-800 transition hover:bg-stone-100 active:scale-95 ${big ? "px-3.5 py-2 text-sm" : "px-3 py-1.5 text-xs"}`}
        >
          <Icon net={n} />
          {big && NAME[n]}
        </a>
      ))}
    </div>
  );
}
