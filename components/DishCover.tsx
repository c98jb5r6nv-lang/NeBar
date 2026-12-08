"use client";

import photoIds from "@/data/photos.json";
import type { Category, Ingredient, Recipe } from "@/lib/types";

// Блюда, для которых есть фото в public/photos/<id>.webp.
const PHOTOS = new Set<string>(photoIds);

// Обложка блюда без фотографий: «тарелка» с главными продуктами на фоне цвета
// основной категории. Классы прописаны целиком, чтобы Tailwind их нашёл.
const BG: Record<Category, string> = {
  "Овощи": "from-lime-100 via-emerald-50 to-emerald-100",
  "Фрукты/Ягоды": "from-pink-100 via-rose-50 to-orange-100",
  "Мясо/Птица": "from-orange-100 via-amber-50 to-rose-100",
  "Рыба/Морепродукты": "from-sky-100 via-cyan-50 to-teal-100",
  "Молочка": "from-amber-50 via-yellow-50 to-orange-50",
  "Крупы/Макароны": "from-amber-100 via-orange-50 to-yellow-100",
  "Бакалея/Соусы": "from-red-100 via-orange-50 to-amber-100",
  "Базовые/Специи": "from-stone-100 via-stone-50 to-amber-50",
};

export default function DishCover({
  recipe, byId, size = "card",
}: { recipe: Recipe; byId: Map<string, Ingredient>; size?: "card" | "hero" | "thumb" }) {
  const main = recipe.ingredients_list
    .filter((ri) => !ri.is_optional)
    .map((ri) => byId.get(ri.ingredient_id))
    .filter((i): i is Ingredient => !!i && !i.is_basic);
  const icons = Array.from(new Set(main.map((i) => i.icon))).slice(0, 3);
  const bg = BG[main[0]?.category ?? "Базовые/Специи"];
  const hero = size === "hero";
  if (size === "thumb") {
    return PHOTOS.has(recipe.id) ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`photos/${recipe.id}.webp`} alt="" loading="lazy" className="h-14 w-16 rounded-xl object-cover" />
    ) : (
      <div className={`grid h-14 w-16 place-items-center rounded-xl bg-gradient-to-br text-2xl ${bg}`}>{icons[0]}</div>
    );
  }

  if (PHOTOS.has(recipe.id)) {
    return (
      <div className={`relative overflow-hidden bg-stone-200 ${hero ? "h-56 w-full rounded-3xl sm:h-72" : "h-44 w-full shrink-0 sm:h-48"}`}>
        {/* Относительный путь работает и в Next.js, и в автономной сборке. */}
        <img
          src={`photos/${recipe.id}.webp`}
          alt={recipe.title}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${bg} ${hero ? "h-56 rounded-3xl sm:h-72" : "h-44 w-full shrink-0 sm:h-48"}`}
      aria-hidden
    >
      <div className={`absolute rounded-full bg-white/70 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.25)] ring-8 ring-white/40 ${hero ? "size-40" : "size-28"}`} />
      <div className="relative flex items-end gap-1">
        {icons[1] && <span className={`${hero ? "text-4xl" : "text-3xl"} -rotate-12 drop-shadow-sm`}>{icons[1]}</span>}
        {icons[0] && <span className={`${hero ? "text-6xl" : "text-5xl"} drop-shadow`}>{icons[0]}</span>}
        {icons[2] && <span className={`${hero ? "text-4xl" : "text-3xl"} rotate-12 drop-shadow-sm`}>{icons[2]}</span>}
      </div>
    </div>
  );
}
