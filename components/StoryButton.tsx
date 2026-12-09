"use client";

import { useState } from "react";
import type { Ingredient, Recipe } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import photoIds from "@/data/photos.json";

const W = 1080;
const H = 1920;
const SITE = "c98jb5r6nv-lang.github.io/NeBar";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Переносит текст по словам, не больше maxLines строк. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…";
  }
  return lines;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Рисует картинку 1080×1920 для сторис: фото блюда, название, время, логотип NeBar. */
export async function drawStory(recipe: Recipe, opts: { title: string; meta: string; cta: string; icons: string[] }): Promise<Blob | null> {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const font = (w: number, px: number) => `${w} ${px}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#059669");
  bg.addColorStop(1, "#064e3b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Логотип: холодильник с листиком + «NeBar».
  ctx.save();
  ctx.translate(W / 2 - 230, 110);
  ctx.scale(3.2, 3.2);
  ctx.fillStyle = "#fff";
  roundRect(ctx, 8, 3, 24, 34, 6);
  ctx.fill();
  ctx.strokeStyle = "#047857";
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(8, 15); ctx.lineTo(32, 15); ctx.stroke();
  ctx.fillStyle = "#047857";
  roundRect(ctx, 12, 7, 2.6, 5, 1.3); ctx.fill();
  roundRect(ctx, 12, 19, 2.6, 8, 1.3); ctx.fill();
  ctx.fillStyle = "#84cc16";
  ctx.fill(new Path2D("M27 21c-5 0-7.5 3.5-7.5 8.5 4.8 0 7.5-3 7.5-8.5z"));
  ctx.restore();
  ctx.font = font(900, 120);
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText("Ne", W / 2 - 90, 175);
  ctx.fillStyle = "#bef264";
  ctx.fillText("Bar", W / 2 - 90 + ctx.measureText("Ne").width, 175);

  // Фото блюда (или большой значок, если фото нет).
  const px = 60, py = 330, pw = W - 120, ph = 810;
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 56);
  ctx.clip();
  const img = (photoIds as string[]).includes(recipe.id) ? await loadImage(`photos/${recipe.id}.webp`) : null;
  if (img) {
    const k = Math.max(pw / img.width, ph / img.height);
    const iw = img.width * k, ih = img.height * k;
    ctx.drawImage(img, px + (pw - iw) / 2, py + (ph - ih) / 2, iw, ih);
  } else {
    ctx.fillStyle = "#ecfccb";
    ctx.fillRect(px, py, pw, ph);
    ctx.font = font(400, 200);
    ctx.textAlign = "center";
    ctx.fillText(opts.icons.slice(0, 3).join(" ") || "🍽", W / 2, py + ph / 2);
    ctx.textAlign = "start";
  }
  ctx.restore();

  // Название и подробности.
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = font(800, 88);
  const lines = wrap(ctx, opts.title, W - 140, 2);
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 1250 + i * 100));
  const y = 1250 + lines.length * 100 + 10;
  ctx.font = font(600, 46);
  ctx.fillStyle = "#d1fae5";
  ctx.fillText(opts.meta, W / 2, y);
  if (opts.icons.length) {
    ctx.font = font(400, 70);
    ctx.fillText(opts.icons.slice(0, 8).join(" "), W / 2, y + 110);
  }

  // Призыв и адрес сайта.
  ctx.fillStyle = "#bef264";
  roundRect(ctx, 120, H - 290, W - 240, 120, 60);
  ctx.fill();
  ctx.fillStyle = "#064e3b";
  ctx.font = font(800, 50);
  ctx.fillText(opts.cta, W / 2, H - 230);
  ctx.fillStyle = "#d1fae5";
  ctx.font = font(500, 38);
  ctx.fillText(SITE, W / 2, H - 110);

  return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
}

/** Кнопка «Для сторис»: делаем картинку на телефоне и отдаём в «Поделиться» (Instagram, WhatsApp…) или сохраняем. */
export default function StoryButton({ recipe, byId }: { recipe: Recipe; byId: Map<string, Ingredient> }) {
  const { t, title } = useI18n();
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");

  const make = async () => {
    setState("busy");
    const icons = recipe.ingredients_list
      .filter((i) => !i.is_optional && !byId.get(i.ingredient_id)?.is_basic)
      .map((i) => byId.get(i.ingredient_id)?.icon ?? "")
      .filter(Boolean);
    const blob = await drawStory(recipe, {
      title: title(recipe),
      meta: `⏱ ${recipe.prep_time_minutes} ${t("min")} · 🔥 ${recipe.calories} ${t("kcal")}`,
      cta: t("storyCta"),
      icons: [...new Set(icons)],
    });
    if (!blob) return setState("idle");
    const file = new File([blob], `nebar-${recipe.id}.png`, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    try {
      if (nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return setState("idle");
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return setState("idle");
    }
    // Нет системного «Поделиться» с файлами — просто скачиваем картинку.
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setState("saved");
  };

  return (
    <button
      type="button"
      onClick={make}
      disabled={state === "busy"}
      className="w-full rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-orange-400 py-3 text-base font-semibold text-white shadow-sm disabled:opacity-70"
    >
      {state === "busy" ? t("storyMaking") : state === "saved" ? t("storySaved") : t("story")}
    </button>
  );
}
