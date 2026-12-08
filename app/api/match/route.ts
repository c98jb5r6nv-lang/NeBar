// GET /api/match?ids=eggs,pasta&maxTime=30&full=1
// Тот же алгоритм на сервере — пригодится для мобильного приложения или бота.

import { matchRecipes } from "@/lib/matcher";
import { getIngredients, getRecipes } from "@/lib/repository";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const ids = (params.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const maxTime = Number(params.get("maxTime"));
  const [ingredients, recipes] = await Promise.all([getIngredients(), getRecipes()]);

  const result = matchRecipes(recipes, ingredients, ids, {
    maxTimeMinutes: Number.isFinite(maxTime) && maxTime > 0 ? maxTime : null,
    onlyFullMatch: params.get("full") === "1",
  });

  const slim = (list: typeof result.ready) =>
    list.map((m) => ({
      id: m.recipe.id,
      title: m.recipe.title,
      prep_time_minutes: m.recipe.prep_time_minutes,
      match_percent: m.matchPercent,
      missing: m.missing,
    }));

  return Response.json({ ready: slim(result.ready), almost: slim(result.almost) });
}
