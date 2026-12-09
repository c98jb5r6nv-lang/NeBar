"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Ingredient, Recipe } from "@/lib/types";
import { matchRecipes, rankCuisine, scoreRecipe, type RecipeMatch } from "@/lib/matcher";
import { I18nProvider, LANGS, isLang, makeI18n, type Lang } from "@/lib/i18n";
import { isStringArray, usePersistent } from "@/lib/usePersistent";
import { addToShopping, isShopList, type ShopItem } from "@/lib/shopping";
import { pickByBudget } from "@/lib/prices";
import { isDiet, recipeDiets, type Diet } from "@/lib/diets";
import { HOLIDAYS, fitsKids, isHoliday, isKidsAge, QUICK_MAX_MIN, rankByList, rankWhere, type HolidayId, type KidsAge } from "@/lib/collections";
import { addToLog, DEFAULT_PROFILE, forToday, isDayLog, isProfile, todayKey, type DayLog, type Profile } from "@/lib/kbju";
import { cookedOrder, isCookedLog, isRatings, pickLucky, prioritizeUrgent, type CookedLog, type Personal, type Ratings } from "@/lib/personal";
import { isFreezable, isLeftover, LEFTOVERS, mergeHave, type LeftoverId } from "@/lib/kitchen";
import WeekMenu from "./WeekMenu";
import KbjuPanel from "./KbjuPanel";
import ThemeToggle from "./ThemeToggle";
import OfflineBadge from "./OfflineBadge";
import FridgeBuilder from "./FridgeBuilder";
import RecipeFeed, { type Filters, type View } from "./RecipeFeed";
import CookingMode from "./CookingMode";
import ShoppingList from "./ShoppingList";
import Logo from "./Logo";
import Home from "./Home";

/** Экран: главная, выбор продуктов или отдельный раздел (бюджет, праздники…). */
type Screen = "home" | "fridge" | "view";

const RECENT_MAX = 20;

interface Props {
  ingredients: Ingredient[];
  recipes: Recipe[];
}

export default function FridgeApp({ ingredients, recipes }: Props) {
  const [lang, setLang] = usePersistent<Lang>("nebar:lang", "kk", isLang);
  const [selected, setSelected] = usePersistent<string[]>("fridge:selected:v1", [], isStringArray);
  const [freezer, setFreezer] = usePersistent<string[]>("nebar:freezer:v1", [], isStringArray);
  // Есть дома = холодильник + морозилка: по этому списку подбираем блюда.
  const have = useMemo(() => mergeHave(selected, freezer), [selected, freezer]);
  const [fridgeMode, setFridgeMode] = useState<"fridge" | "freezer">("fridge");
  const [leftover, setLeftover] = usePersistent<LeftoverId>("nebar:leftover:v1", "plov", isLeftover);
  const [favorites, setFavorites] = usePersistent<string[]>("nebar:favorites:v1", [], isStringArray);
  const [recent, setRecent] = usePersistent<string[]>("nebar:recent:v1", [], isStringArray);
  const [shopping, setShopping] = usePersistent<ShopItem[]>("nebar:shopping:v1", [], isShopList);
  const [filters, setFilters] = useState<Filters>({ maxTime: null, onlyFull: false });
  const [diets, setDiets] = usePersistent<Diet[]>("nebar:diets:v1", [], (v): v is Diet[] => Array.isArray(v) && v.every(isDiet));
  const [cooking, setCooking] = useState<RecipeMatch | null>(null);
  const [luckyMode, setLuckyMode] = useState(false);
  const [view, setView] = useState<View>(null);
  const [screen, setScreen] = useState<Screen>("home");
  const [fridgeSearch, setFridgeSearch] = useState({ q: "", focus: false, key: 0 });
  const [shopOpen, setShopOpen] = useState(false);
  const [budget, setBudget] = usePersistent<number>("nebar:budget:v1", 2000, (v): v is number => typeof v === "number" && v > 0);

  // Ближайший праздник по сезону: зимой — Новый год, весной — Наурыз.
  const [holiday, setHoliday] = useState<HolidayId>(() => {
    const m = new Date().getMonth();
    return m === 11 || m === 0 ? "newyear" : m >= 1 && m <= 3 ? "nauryz" : "toy";
  });
  const [kidsAge, setKidsAge] = usePersistent<KidsAge>("nebar:kids-age:v1", 3, isKidsAge);
  const [profile, setProfile] = usePersistent<Profile | null>("nebar:profile:v1", null, (v): v is Profile | null => v === null || isProfile(v));
  const [dayLog, setDayLog] = usePersistent<DayLog>("nebar:daylog:v1", { date: "", items: [] }, isDayLog);
  const today = forToday(dayLog);
  const [urgentRaw, setUrgent] = usePersistent<string[]>("nebar:urgent:v1", [], isStringArray);
  const [ratings, setRatings] = usePersistent<Ratings>("nebar:ratings:v1", {}, isRatings);
  const [cooked, setCooked] = usePersistent<CookedLog>("nebar:cooked:v1", {}, isCookedLog);
  // «Скоро испортится» имеет смысл только для отмеченных продуктов.
  const urgent = useMemo(() => new Set(urgentRaw.filter((id) => selected.includes(id))), [urgentRaw, selected]);
  const personal = useMemo<Personal>(() => ({ urgent, ratings, cooked }), [urgent, ratings, cooked]);

  const i18n = useMemo(() => makeI18n(lang), [lang]);
  // Язык страницы для экранных дикторов и переносов слов.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const freezableIngredients = useMemo(() => ingredients.filter((i) => i.is_basic || isFreezable(i)), [ingredients]);
  const byId = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);
  const recipeById = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const basicIds = useMemo(() => new Set(ingredients.filter((i) => i.is_basic).map((i) => i.id)), [ingredients]);

  // Фильтр по диетам применяем ко всей базе сразу: он действует на все разделы.
  const shown = useMemo(() => {
    if (diets.length === 0) return recipes;
    return recipes.filter((r) => {
      const d = recipeDiets(r, byId);
      return diets.every((x) => d.has(x));
    });
  }, [recipes, diets, byId]);

  const opts = { maxTimeMinutes: filters.maxTime, onlyFullMatch: filters.onlyFull };

  const result = useMemo(() => {
    const r = matchRecipes(shown, ingredients, have, opts);
    // Блюда, которые спасают «скоро испортится», — первыми в каждой группе.
    return { ...r, ready: prioritizeUrgent(r.ready, urgent), almost: prioritizeUrgent(r.almost, urgent) };
  }, [shown, ingredients, have, filters, urgent]); // eslint-disable-line react-hooks/exhaustive-deps

  // Подборка: кухня, избранное или история.
  const collection = useMemo((): RecipeMatch[] | null => {
    if (!view || view === "budget" || view === "week" || view === "kbju") return null;
    const set0 = new Set(have);
    if (view === "leftovers") return rankByList(shown, LEFTOVERS.find((l) => l.id === leftover)?.ids ?? [], set0, basicIds);
    if (view === "holiday") return rankByList(shown, HOLIDAYS.find((h) => h.id === holiday)?.ids ?? [], set0, basicIds);
    if (view === "quick") return rankWhere(shown, (r) => r.prep_time_minutes <= QUICK_MAX_MIN, set0, basicIds);
    if (view === "kids") return rankWhere(shown, (r) => fitsKids(r, kidsAge) && (!filters.maxTime || r.prep_time_minutes <= filters.maxTime), set0, basicIds);
    if (view !== "fav" && view !== "recent" && view !== "cooked") return rankCuisine(shown, ingredients, have, view, opts);
    const set = new Set(have);
    const ids = view === "fav" ? favorites : view === "cooked" ? cookedOrder(cooked) : recent;
    return ids
      .map((id) => recipeById.get(id))
      .filter((r): r is Recipe => !!r && shown.includes(r))
      .map((r) => {
        const s = scoreRecipe(r, set, basicIds);
        return { ...s, group: s.missing.length === 0 ? "ready" : "almost" } as RecipeMatch;
      });
  }, [view, shown, ingredients, have, filters, favorites, recent, recipeById, basicIds, holiday, kidsAge, cooked, leftover]); // eslint-disable-line react-hooks/exhaustive-deps

  // «Что поесть за N ₸»: продукты из холодильника бесплатны, считаем только покупки.
  const budgetResult = useMemo(() => {
    if (view !== "budget") return null;
    const set = new Set(have);
    const all = shown
      .filter((r) => !filters.maxTime || r.prep_time_minutes <= filters.maxTime)
      .map((r) => {
        const s = scoreRecipe(r, set, basicIds);
        return { ...s, group: s.missing.length === 0 ? "ready" : "almost" } as RecipeMatch;
      });
    return pickByBudget(all, budget, basicIds, set);
  }, [view, shown, have, basicIds, budget, filters.maxTime]);

  // Ссылка вида …#r=plov сразу открывает рецепт (так работают «Поделиться»).
  useEffect(() => {
    const open = () => {
      const m = window.location.hash.match(/^#r=(.+)$/);
      const r = m && recipeById.get(decodeURIComponent(m[1]));
      if (!r) return;
      const s = scoreRecipe(r, new Set(have), basicIds);
      setCooking({ ...s, group: s.missing.length === 0 ? "ready" : "almost" });
      history.replaceState(history.state, "", window.location.pathname + window.location.search);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [recipeById]); // eslint-disable-line react-hooks/exhaustive-deps

  // Экраны пишем в историю браузера: системный жест «назад» на телефоне возвращает на главную.
  useEffect(() => {
    history.replaceState({ ...(history.state ?? {}), nebar: { s: "home", v: null } }, "");
    const onPop = (e: PopStateEvent) => {
      const st = (e.state as { nebar?: { s: Screen; v: View } } | null)?.nebar;
      setScreen(st?.s ?? "home");
      setView(st?.v ?? null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = useCallback((s: Screen, v: View = null) => {
    setScreen(s);
    setView(v);
    history.pushState({ nebar: { s, v } }, "");
    window.scrollTo(0, 0);
  }, []);
  const goHome = useCallback(() => {
    if ((history.state as { nebar?: { s: Screen } } | null)?.nebar?.s && history.state.nebar.s !== "home") history.back();
    else { setScreen("home"); setView(null); }
  }, []);
  const openFridge = useCallback((q = "", toFreezer = false) => {
    setFridgeSearch((p) => ({ q, focus: !!q, key: p.key + 1 }));
    setFridgeMode(toFreezer ? "freezer" : "fridge");
    go("fridge");
  }, [go]);

  // «/» — сразу в поиск (как на многих сайтах), если не печатаем в другом поле.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
      const search = document.querySelector<HTMLInputElement>('main input[type="search"]');
      if (search) {
        e.preventDefault();
        search.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleFavorite = useCallback(
    (id: string) => setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev])),
    [setFavorites],
  );

  const startCooking = useCallback(
    (m: RecipeMatch) => {
      setCooking(m);
      setRecent((prev) => [m.recipe.id, ...prev.filter((x) => x !== m.recipe.id)].slice(0, RECENT_MAX));
    },
    [setRecent],
  );

  const addMissing = useCallback(
    (m: RecipeMatch) => setShopping((prev) => addToShopping(prev, m.missing, m.recipe.id)),
    [setShopping],
  );
  const shoppingIds = useMemo(() => new Set(shopping.filter((i) => !i.done).map((i) => i.id)), [shopping]);
  const toBuy = shoppingIds.size;

  const lucky = useCallback((avoidId?: string) => {
    const set = new Set(have);
    const all = shown.map((r) => {
      const s = scoreRecipe(r, set, basicIds);
      return { ...s, group: s.missing.length === 0 ? "ready" : "almost" } as RecipeMatch;
    });
    const m = pickLucky(have.length ? result.ready : [], have.length ? result.almost : [], all, urgent, Math.random, avoidId);
    if (m) { startCooking(m); setLuckyMode(true); }
  }, [have, shown, basicIds, result, urgent, startCooking]);

  const toggleUrgent = useCallback(
    (id: string) => setUrgent((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [setUrgent],
  );

  const ate = useCallback((id: string, servings: number) => setDayLog((prev) => addToLog(prev, id, servings, todayKey())), [setDayLog]);

  const total = view === "week" ? 7 : view === "kbju" ? today.items.length : budgetResult
    ? budgetResult.fits.length + budgetResult.maybe.length
    : collection ? collection.length : result.ready.length + result.almost.length;

  return (
    <I18nProvider lang={lang}>
      <div className="min-h-dvh pb-24 lg:pb-8" lang={lang}>
        <header className="keep-light sticky top-0 z-20 bg-gradient-to-b from-emerald-600 to-emerald-700 shadow-md shadow-emerald-900/10">
          <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 pb-2.5 pt-3 lg:px-8">
            <div className="flex justify-start" role="group" aria-label={i18n.t("language")}>
              <div className="flex rounded-full bg-emerald-800/40 p-0.5">
                {LANGS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={lang === l.id}
                    onClick={() => setLang(l.id)}
                    className={`rounded-full px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs ${
                      lang === l.id ? "bg-white text-emerald-800" : "text-emerald-50 hover:bg-white/10"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col items-center text-center">
              <h1 className="m-0">
                <button type="button" onClick={goHome} aria-label={i18n.t("home")} className="block">
                  <Logo />
                </button>
                <span className="sr-only"> — {i18n.t("tagline")}</span>
              </h1>
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <ThemeToggle label={(k) => i18n.t(k)} />
              <button
                type="button"
                onClick={() => setShopOpen(true)}
                aria-label={i18n.t("shoppingOpen")}
                className="relative grid size-11 place-items-center rounded-full bg-white/15 text-xl transition hover:bg-white/25 active:scale-95"
              >
                🛒
                {toBuy > 0 && (
                  <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-lime-300 px-1 text-xs font-bold text-emerald-900">
                    {toBuy}
                  </span>
                )}
              </button>
            </div>
            <p className="col-span-3 -mt-0.5 text-center text-xs font-medium text-emerald-50/90">{i18n.t("tagline")}</p>
            <OfflineBadge text={i18n.t("offline")} />
          </div>
        </header>

        {screen === "home" && (
          <main className="mx-auto max-w-[1440px] px-4 py-5 lg:px-8 lg:py-8">
            <Home
              recipes={shown}
              ingredients={ingredients}
              selected={selected}
              onToggle={toggle}
              byId={byId}
              selectedCount={have.length}
              readyCount={result.ready.length + result.almost.length}
              favoritesCount={favorites.length}
              recentCount={recent.length}
              toBuy={toBuy}
              onCook={startCooking}
              onOpenFridge={openFridge}
              onOpenView={(v) => go("view", v)}
              onOpenShopping={() => setShopOpen(true)}
              onLucky={() => lucky()}
              urgentNames={[...urgent].map((id) => i18n.ing(byId.get(id), id).toLowerCase())}
              cookedCount={cookedOrder(cooked).length}
              freezerCount={freezer.length}
            />
          </main>
        )}

        {screen === "fridge" && (
          <main className="mx-auto max-w-[1440px] px-4 py-4 lg:px-8">
          <button type="button" onClick={goHome} className="mb-3 flex items-center gap-1 rounded-full px-1 py-1 text-sm font-semibold text-emerald-700 hover:underline">
            ← {i18n.t("home")}
          </button>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
              <section aria-labelledby="fridge-title" className="lg:sticky lg:top-28 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto lg:pr-1">
                <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-stone-200/70 p-1" role="tablist">
                  {(["fridge", "freezer"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={fridgeMode === m}
                      onClick={() => setFridgeMode(m)}
                      className={`rounded-xl py-2.5 text-sm font-semibold transition ${fridgeMode === m ? (m === "freezer" ? "bg-sky-600 text-white shadow-sm" : "bg-emerald-600 text-white shadow-sm") : "text-stone-600"}`}
                    >
                      {m === "fridge" ? `🧊 ${i18n.t("fridgeTab")}` : `❄️ ${i18n.t("freezer")}`}
                      {(m === "fridge" ? selected : freezer).length > 0 && ` · ${(m === "fridge" ? selected : freezer).length}`}
                    </button>
                  ))}
                </div>
                {fridgeMode === "fridge" ? (
                  <FridgeBuilder urgent={[...urgent]} onToggleUrgent={toggleUrgent} key={fridgeSearch.key} ingredients={ingredients} selected={selected} onToggle={toggle} onSet={setSelected} initialQuery={fridgeSearch.q} autoFocus={fridgeSearch.focus} />
                ) : (
                  <FridgeBuilder
                    key={`fz${fridgeSearch.key}`}
                    ingredients={freezableIngredients}
                    selected={freezer}
                    onToggle={(id) => setFreezer((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))}
                    onSet={setFreezer}
                    variant="freezer"
                  />
                )}
              </section>
              <section id="results" aria-labelledby="results-title" className="scroll-mt-28">
            <RecipeFeed
              result={result}
              byId={byId}
              filters={filters}
              onFiltersChange={setFilters}
              hasSelection={have.length > 0}
              onCook={startCooking}
              view={view}
              onViewChange={(v) => (v ? go("view", v) : goHome())}
              collection={collection}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              recentCount={recent.length}
              onClearRecent={() => setRecent([])}
              shoppingIds={shoppingIds}
              onAddMissing={addMissing}
              budget={budget}
              onBudgetChange={setBudget}
              budgetResult={budgetResult}
              diets={diets}
              onDietsChange={setDiets}
              allRecipes={recipes}
              personal={personal}
              leftover={leftover}
              onLeftoverChange={setLeftover}
              onLucky={() => lucky()}
              holiday={holiday}
              onHolidayChange={setHoliday}
              kidsAge={kidsAge}
              onKidsAgeChange={setKidsAge}
              kbjuPanel={
                view === "kbju" ? (
                  <KbjuPanel
                    profile={profile ?? DEFAULT_PROFILE}
                    hasProfile={!!profile}
                    onProfileChange={setProfile}
                    log={today}
                    onLogChange={setDayLog}
                    recipeById={recipeById}
                    byId={byId}
                    basicIds={basicIds}
                    selected={have}
                    onCook={startCooking}
                  />
                ) : null
              }
              weekMenu={
                view === "week" ? (
                  <WeekMenu
                    recipes={shown}
                    byId={byId}
                    selected={have}
                    basicIds={basicIds}
                    onCook={startCooking}
                    onAddToShopping={(list) => setShopping((prev) => list.reduce((acc, x) => addToShopping(acc, x.ids, x.recipeId), prev))}
                  />
                ) : null
              }
            />
              </section>
            </div>
          </main>
        )}

        {screen === "view" && (
          <main className="mx-auto max-w-[1440px] px-4 py-4 lg:px-8">
          <button type="button" onClick={goHome} className="mb-3 flex items-center gap-1 rounded-full px-1 py-1 text-sm font-semibold text-emerald-700 hover:underline">
            ← {i18n.t("home")}
          </button>
            <section id="results" aria-labelledby="results-title">
            <RecipeFeed
              layout="wide"
              result={result}
              byId={byId}
              filters={filters}
              onFiltersChange={setFilters}
              hasSelection={have.length > 0}
              onCook={startCooking}
              view={view}
              onViewChange={(v) => (v ? go("view", v) : goHome())}
              collection={collection}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              recentCount={recent.length}
              onClearRecent={() => setRecent([])}
              shoppingIds={shoppingIds}
              onAddMissing={addMissing}
              budget={budget}
              onBudgetChange={setBudget}
              budgetResult={budgetResult}
              diets={diets}
              onDietsChange={setDiets}
              allRecipes={recipes}
              personal={personal}
              leftover={leftover}
              onLeftoverChange={setLeftover}
              onLucky={() => lucky()}
              holiday={holiday}
              onHolidayChange={setHoliday}
              kidsAge={kidsAge}
              onKidsAgeChange={setKidsAge}
              kbjuPanel={
                view === "kbju" ? (
                  <KbjuPanel
                    profile={profile ?? DEFAULT_PROFILE}
                    hasProfile={!!profile}
                    onProfileChange={setProfile}
                    log={today}
                    onLogChange={setDayLog}
                    recipeById={recipeById}
                    byId={byId}
                    basicIds={basicIds}
                    selected={have}
                    onCook={startCooking}
                  />
                ) : null
              }
              weekMenu={
                view === "week" ? (
                  <WeekMenu
                    recipes={shown}
                    byId={byId}
                    selected={have}
                    basicIds={basicIds}
                    onCook={startCooking}
                    onAddToShopping={(list) => setShopping((prev) => list.reduce((acc, x) => addToShopping(acc, x.ids, x.recipeId), prev))}
                  />
                ) : null
              }
            />
            </section>
          </main>
        )}

        {screen === "fridge" && have.length > 0 && (
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 p-3 backdrop-blur lg:hidden">
            <a
              href="#results"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-base font-semibold text-white shadow-lg shadow-emerald-600/20 active:scale-[0.99]"
            >
              {i18n.t("showRecipes")}
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-sm">{total}</span>
            </a>
          </div>
        )}

        {cooking && (
          <CookingMode
            key={cooking.recipe.id}
            match={cooking}
            byId={byId}
            onClose={() => { setCooking(null); setLuckyMode(false); }}
            favorite={favorites.includes(cooking.recipe.id)}
            onToggleFavorite={() => toggleFavorite(cooking.recipe.id)}
            inShopping={cooking.missing.length > 0 && cooking.missing.every((id) => shoppingIds.has(id))}
            onAddMissing={() => addMissing(cooking)}
            onAte={(servings) => ate(cooking.recipe.id, servings)}
            rating={ratings[cooking.recipe.id] ?? 0}
            onRate={(n) => setRatings((p) => ({ ...p, [cooking.recipe.id]: n }))}
            cookedTimes={cooked[cooking.recipe.id] ?? []}
            onCooked={(ts) => setCooked((p) => ({ ...p, [cooking.recipe.id]: [...(p[cooking.recipe.id] ?? []), ts] }))}
            onLuckyAgain={luckyMode ? () => lucky(cooking.recipe.id) : undefined}
            have={new Set(have)}
          />
        )}

        {shopOpen && (
          <ShoppingList
            items={shopping}
            onChange={setShopping}
            byId={byId}
            recipeById={recipeById}
            onClose={() => setShopOpen(false)}
          />
        )}
      </div>
    </I18nProvider>
  );
}
