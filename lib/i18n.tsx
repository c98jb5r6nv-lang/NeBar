"use client";

// Интерфейс на трёх языках: русский, казахский, английский.
// Переведены интерфейс, названия продуктов, блюд, категорий и единицы измерения.
// Описания и шаги рецептов пока остаются на русском.

import { createContext, useContext, useMemo, type ReactNode } from "react";
import ingKk from "@/data/i18n/ingredients.kk.json";
import ingEn from "@/data/i18n/ingredients.en.json";
import recKk from "@/data/i18n/recipes.kk.json";
import recEn from "@/data/i18n/recipes.en.json";
import type { Category, CuisineId, Difficulty, Ingredient, Recipe } from "./types";

export const LANGS = [
  { id: "ru", label: "RU", speech: "ru-RU" },
  { id: "kk", label: "ҚАЗ", speech: "kk-KZ" },
  { id: "en", label: "EN", speech: "en-US" },
] as const;
export type Lang = (typeof LANGS)[number]["id"];
export const isLang = (v: unknown): v is Lang => v === "ru" || v === "kk" || v === "en";

const ru = {
  tagline: "Что приготовить из того, что есть в холодильнике",
  fridge: "Мой холодильник",
  fridgeEmpty: "Отметьте, что у вас есть",
  fridgeCount: "Выбрано продуктов: {n}",
  clear: "🧹 Очистить",
  searchPh: "Найти продукт: сыр, яйца, рис…",
  searchLabel: "Поиск продукта",
  all: "Все",
  notFound: "Ничего не нашлось по запросу «{q}»",
  always: "Всегда есть:",
  alwaysNote: "Эти продукты не нужно отмечать.",
  voice: "🎤 Сказать голосом",
  voiceListening: "Слушаю… назовите продукты",
  voiceAdded: "Добавлено: {list}",
  voiceNothing: "Не расслышал продуктов в «{q}». Попробуйте ещё раз.",
  voiceUnsupported: "Голосовой ввод не поддерживается в этом браузере. Откройте сайт в Chrome или Safari.",
  voiceDenied: "Нет доступа к микрофону. Разрешите его в настройках браузера.",
  recipes: "Рецепты",
  topByCuisine: "Топ блюд по кухням",
  mine: "Мои",
  favorites: "Избранное",
  recent: "Недавно",
  favEmpty: "Нажмите ♡ на карточке, чтобы сохранить блюдо.",
  recentEmpty: "Здесь появятся блюда, которые вы открывали в режиме «Готовлю сейчас».",
  clearRecent: "Очистить историю",
  upTo15: "⚡ До 15 минут",
  upTo30: "⏱ До 30 минут",
  only100: "✅ Только 100%",
  topOf: "Топ блюд: {name}",
  cuisineNoteSel: "Сначала то, для чего у вас больше продуктов",
  cuisineNoteEmpty: "Отметьте продукты, и подборка покажет, чего не хватает",
  noneWithFilters: "С такими фильтрами блюд не нашлось.",
  backToAll: "← Ко всем рецептам по холодильнику",
  emptyTitle: "Откройте холодильник и отметьте продукты",
  emptyHint: "Или нажмите на готовый набор, например «Набор студента».",
  noMatchTitle: "Подходящих рецептов пока нет",
  noMatchHint: "Добавьте ещё продуктов или ослабьте фильтры.",
  groupReady: "🍳 Можно приготовить прямо сейчас",
  groupAlmost: "🛒 Не хватает 1–2 продуктов",
  showMore: "Показать ещё {n} из {rest}",
  showRecipes: "Показать рецепты",
  missing: "Не хватает: {list}",
  andMore: "{list} и ещё {n}",
  optional: "По желанию: {list}",
  min: "мин",
  kcal: "ккал",
  time: "Время",
  calories: "Калории",
  difficulty: "Сложность",
  cookNow: "👩‍🍳 Готовлю сейчас",
  favAdd: "Добавить в избранное",
  favRemove: "Убрать из избранного",
  toList: "🛒 В список",
  inList: "✓ В списке",
  cookingNow: "Готовлю сейчас",
  servings: "Порции",
  servingsShort: "порц.",
  less: "Меньше порций",
  more: "Больше порций",
  close: "Закрыть",
  ingredients: "Ингредиенты",
  optionalMark: "(по желанию)",
  no: "нет",
  addMissing: "🛒 Добавить недостающее в список покупок",
  addedMissing: "✓ Недостающее уже в списке покупок",
  steps: "Приготовление",
  stepsRuNote: "",
  enjoy: "Приятного аппетита!",
  shopping: "Список покупок",
  shoppingOpen: "Открыть список покупок",
  shoppingEmpty: "Список пуст. Нажмите «🛒 В список» на рецепте, где чего-то не хватает.",
  shoppingFor: "для: {list}",
  share: "WhatsApp",
  copy: "Скопировать",
  copied: "Скопировано ✓",
  clearBought: "Убрать купленное",
  clearAll: "Очистить всё",
  shoppingTitle: "🛒 Купить (NeBar):",
  remove: "Удалить",
  timerStart: "▶ Старт",
  timerDone: "Готово! 🔔",
  timerReset: "Сбросить таймер",
  language: "Язык",
  budget: "По бюджету",
  budgetTitle: "Что поесть за {sum}",
  budgetHint: "Цена целого блюда по рецепту. Продукты из вашего холодильника не считаем.",
  budgetCustom: "Своя сумма, ₸",
  budgetFits: "Точно уложитесь",
  budgetMaybe: "Может уложиться: не у всех продуктов есть цена",
  budgetNone: "На эту сумму блюд с известной ценой не нашлось. Попробуйте сумму побольше или отметьте продукты в холодильнике.",
  budgetSpend: "потратить {cost} на {n} порц.",
  costApprox: "≈ {sum}",
  costFrom: "от {sum}",
  cost: "Стоимость",
  costFor: "{cost} на {n} порц.",
  toBuyCost: "докупить {cost}",
  priceNote: "Цены примерные: средние по Казахстану на {date}, данные Бюро национальной статистики. «от» значит, что для части продуктов цены нет.",
  unitKg: "кг",
  unitL: "л",
  unitPcs: "шт.",
};
type Dict = typeof ru;

const kk: Dict = {
  tagline: "Тоңазытқыштағы өніммен не дайындауға болады",
  fridge: "Менің тоңазытқышым",
  fridgeEmpty: "Барын белгілеңіз",
  fridgeCount: "Таңдалған өнім: {n}",
  clear: "🧹 Тазалау",
  searchPh: "Өнімді іздеу: ірімшік, жұмыртқа, күріш…",
  searchLabel: "Өнімді іздеу",
  all: "Барлығы",
  notFound: "«{q}» бойынша ештеңе табылмады",
  always: "Әрқашан бар:",
  alwaysNote: "Бұл өнімдерді белгілеудің қажеті жоқ.",
  voice: "🎤 Дауыспен айту",
  voiceListening: "Тыңдап тұрмын… өнімдерді атаңыз",
  voiceAdded: "Қосылды: {list}",
  voiceNothing: "«{q}» ішінен өнім естілмеді. Қайталап көріңіз.",
  voiceUnsupported: "Бұл браузерде дауыспен енгізу жоқ. Сайтты Chrome немесе Safari-де ашыңыз.",
  voiceDenied: "Микрофонға рұқсат жоқ. Браузер баптауларында рұқсат беріңіз.",
  recipes: "Рецепттер",
  topByCuisine: "Ас үйлер бойынша үздік тағамдар",
  mine: "Менікі",
  favorites: "Таңдаулылар",
  recent: "Тарих",
  favEmpty: "Тағамды сақтау үшін карточкадағы ♡ басыңыз.",
  recentEmpty: "«Қазір пісіремін» режимінде ашқан тағамдарыңыз осында шығады.",
  clearRecent: "Тарихты тазалау",
  upTo15: "⚡ 15 минутқа дейін",
  upTo30: "⏱ 30 минутқа дейін",
  only100: "✅ Тек 100%",
  topOf: "Үздік тағамдар: {name}",
  cuisineNoteSel: "Алдымен өнімі көбірек барлары",
  cuisineNoteEmpty: "Өнімдерді белгілеңіз, сонда не жетпейтіні көрінеді",
  noneWithFilters: "Мұндай сүзгілермен тағам табылмады.",
  backToAll: "← Тоңазытқыш бойынша барлық рецептке",
  emptyTitle: "Тоңазытқышты ашып, өнімдерді белгілеңіз",
  emptyHint: "Немесе дайын жиынтықты басыңыз, мысалы «Студент жиынтығы».",
  noMatchTitle: "Әзірге сәйкес рецепт жоқ",
  noMatchHint: "Тағы өнім қосыңыз немесе сүзгілерді алыңыз.",
  groupReady: "🍳 Дәл қазір дайындауға болады",
  groupAlmost: "🛒 1–2 өнім жетпейді",
  showMore: "Тағы {n} көрсету ({rest} ішінен)",
  showRecipes: "Рецепттерді көрсету",
  missing: "Жетпейді: {list}",
  andMore: "{list} және тағы {n}",
  optional: "Қалауыңызша: {list}",
  min: "мин",
  kcal: "ккал",
  time: "Уақыт",
  calories: "Калория",
  difficulty: "Күрделілігі",
  cookNow: "👩‍🍳 Қазір пісіремін",
  favAdd: "Таңдаулыға қосу",
  favRemove: "Таңдаулыдан алу",
  toList: "🛒 Тізімге",
  inList: "✓ Тізімде",
  cookingNow: "Қазір пісіремін",
  servings: "Порция",
  servingsShort: "порц.",
  less: "Азырақ порция",
  more: "Көбірек порция",
  close: "Жабу",
  ingredients: "Құрамы",
  optionalMark: "(қалауыңызша)",
  no: "жоқ",
  addMissing: "🛒 Жетпейтінін сатып алу тізіміне қосу",
  addedMissing: "✓ Жетпейтіні тізімде",
  steps: "Дайындалуы",
  stepsRuNote: "Қадамдар әзірге орыс тілінде.",
  enjoy: "Ас болсын!",
  shopping: "Сатып алу тізімі",
  shoppingOpen: "Сатып алу тізімін ашу",
  shoppingEmpty: "Тізім бос. Бірдеңе жетпейтін рецептте «🛒 Тізімге» басыңыз.",
  shoppingFor: "қажет: {list}",
  share: "WhatsApp",
  copy: "Көшіру",
  copied: "Көшірілді ✓",
  clearBought: "Алынғанын өшіру",
  clearAll: "Барлығын тазалау",
  shoppingTitle: "🛒 Сатып алу (NeBar):",
  remove: "Өшіру",
  timerStart: "▶ Бастау",
  timerDone: "Дайын! 🔔",
  timerReset: "Таймерді қайтару",
  language: "Тіл",
  budget: "Бюджет бойынша",
  budgetTitle: "{sum} ақшаға не жеуге болады",
  budgetHint: "Рецепт бойынша тағамның толық бағасы. Тоңазытқыштағы өнімдер есептелмейді.",
  budgetCustom: "Өз сомаңыз, ₸",
  budgetFits: "Міндетті түрде жетеді",
  budgetMaybe: "Жетуі мүмкін: кейбір өнімнің бағасы жоқ",
  budgetNone: "Бұл сомаға бағасы белгілі тағам табылмады. Көбірек соманы көріңіз немесе тоңазытқыштағы өнімдерді белгілеңіз.",
  budgetSpend: "{n} порцияға {cost} жұмсау",
  costApprox: "≈ {sum}",
  costFrom: "{sum} бастап",
  cost: "Құны",
  costFor: "{n} порцияға {cost}",
  toBuyCost: "сатып алу {cost}",
  priceNote: "Бағалар шамамен: {date} күнгі Қазақстан бойынша орташа баға, Ұлттық статистика бюросының деректері. «бастап» кейбір өнімнің бағасы жоқ екенін білдіреді.",
  unitKg: "кг",
  unitL: "л",
  unitPcs: "дана",
};

const en: Dict = {
  tagline: "What to cook with what's in your fridge",
  fridge: "My fridge",
  fridgeEmpty: "Tick what you have",
  fridgeCount: "Selected: {n}",
  clear: "🧹 Clear",
  searchPh: "Find a product: cheese, eggs, rice…",
  searchLabel: "Search products",
  all: "All",
  notFound: "Nothing found for “{q}”",
  always: "Always at home:",
  alwaysNote: "No need to tick these.",
  voice: "🎤 Say it",
  voiceListening: "Listening… name your products",
  voiceAdded: "Added: {list}",
  voiceNothing: "Couldn't catch any products in “{q}”. Try again.",
  voiceUnsupported: "Voice input isn't supported in this browser. Open the site in Chrome or Safari.",
  voiceDenied: "No microphone access. Allow it in your browser settings.",
  recipes: "Recipes",
  topByCuisine: "Top dishes by cuisine",
  mine: "Mine",
  favorites: "Favorites",
  recent: "Recent",
  favEmpty: "Tap ♡ on a card to save a dish.",
  recentEmpty: "Dishes you open in “Cook now” mode will show up here.",
  clearRecent: "Clear history",
  upTo15: "⚡ Up to 15 min",
  upTo30: "⏱ Up to 30 min",
  only100: "✅ 100% only",
  topOf: "Top dishes: {name}",
  cuisineNoteSel: "Dishes you have the most products for come first",
  cuisineNoteEmpty: "Tick products to see what's missing",
  noneWithFilters: "No dishes match these filters.",
  backToAll: "← Back to all recipes for my fridge",
  emptyTitle: "Open the fridge and tick your products",
  emptyHint: "Or tap a ready-made set, like “Student set”.",
  noMatchTitle: "No matching recipes yet",
  noMatchHint: "Add more products or loosen the filters.",
  groupReady: "🍳 You can cook these right now",
  groupAlmost: "🛒 Missing 1–2 products",
  showMore: "Show {n} more of {rest}",
  showRecipes: "Show recipes",
  missing: "Missing: {list}",
  andMore: "{list} and {n} more",
  optional: "Optional: {list}",
  min: "min",
  kcal: "kcal",
  time: "Time",
  calories: "Calories",
  difficulty: "Difficulty",
  cookNow: "👩‍🍳 Cook now",
  favAdd: "Add to favorites",
  favRemove: "Remove from favorites",
  toList: "🛒 To list",
  inList: "✓ On list",
  cookingNow: "Cooking now",
  servings: "Servings",
  servingsShort: "serv.",
  less: "Fewer servings",
  more: "More servings",
  close: "Close",
  ingredients: "Ingredients",
  optionalMark: "(optional)",
  no: "none",
  addMissing: "🛒 Add missing items to shopping list",
  addedMissing: "✓ Missing items are on your list",
  steps: "Method",
  stepsRuNote: "Steps are in Russian for now.",
  enjoy: "Enjoy your meal!",
  shopping: "Shopping list",
  shoppingOpen: "Open shopping list",
  shoppingEmpty: "Your list is empty. Tap “🛒 To list” on a recipe that's missing something.",
  shoppingFor: "for: {list}",
  share: "WhatsApp",
  copy: "Copy",
  copied: "Copied ✓",
  clearBought: "Remove bought",
  clearAll: "Clear all",
  shoppingTitle: "🛒 To buy (NeBar):",
  remove: "Remove",
  timerStart: "▶ Start",
  timerDone: "Done! 🔔",
  timerReset: "Reset timer",
  language: "Language",
  budget: "By budget",
  budgetTitle: "What to eat for {sum}",
  budgetHint: "Cost of the whole dish per recipe. Products already in your fridge are free.",
  budgetCustom: "Your amount, ₸",
  budgetFits: "Fits for sure",
  budgetMaybe: "Might fit: some products have no price",
  budgetNone: "No dishes with known prices for this amount. Try a bigger sum or tick what's in your fridge.",
  budgetSpend: "spend {cost} for {n} serv.",
  costApprox: "≈ {sum}",
  costFrom: "from {sum}",
  cost: "Cost",
  costFor: "{cost} for {n} serv.",
  toBuyCost: "to buy {cost}",
  priceNote: "Approximate prices: Kazakhstan averages as of {date}, Bureau of National Statistics data. “from” means some products have no price yet.",
  unitKg: "kg",
  unitL: "l",
  unitPcs: "pcs",
};

export const DICTS: Record<Lang, Dict> = { ru, kk, en };
export type TKey = keyof Dict;

const CATEGORY_NAMES: Record<Exclude<Lang, "ru">, Record<Category, string>> = {
  kk: {
    "Овощи": "Көкөніс", "Фрукты/Ягоды": "Жеміс/Жидек", "Мясо/Птица": "Ет/Құс", "Рыба/Морепродукты": "Балық/Теңіз өнімі",
    "Молочка": "Сүт өнімі", "Крупы/Макароны": "Жарма/Макарон", "Бакалея/Соусы": "Бакалея/Тұздық", "Базовые/Специи": "Негізгі/Дәмдеуіш",
  },
  en: {
    "Овощи": "Vegetables", "Фрукты/Ягоды": "Fruit/Berries", "Мясо/Птица": "Meat/Poultry", "Рыба/Морепродукты": "Fish/Seafood",
    "Молочка": "Dairy", "Крупы/Макароны": "Grains/Pasta", "Бакалея/Соусы": "Pantry/Sauces", "Базовые/Специи": "Basics/Spices",
  },
};

const CUISINE_NAMES: Record<Lang, Record<CuisineId, string>> = {
  ru: { kz: "Казахстан", uz: "Узбекистан", kg: "Кыргызстан", eu: "Европа" },
  kk: { kz: "Қазақстан", uz: "Өзбекстан", kg: "Қырғызстан", eu: "Еуропа" },
  en: { kz: "Kazakhstan", uz: "Uzbekistan", kg: "Kyrgyzstan", eu: "Europe" },
};

const COUNTRIES: Record<Exclude<Lang, "ru">, Record<string, string>> = {
  kk: { "Украина": "Украина", "Италия": "Италия", "Франция": "Франция", "Испания": "Испания", "Греция": "Грекия", "Венгрия": "Венгрия", "Австрия": "Австрия", "Швеция": "Швеция", "Германия": "Германия" },
  en: { "Украина": "Ukraine", "Италия": "Italy", "Франция": "France", "Испания": "Spain", "Греция": "Greece", "Венгрия": "Hungary", "Австрия": "Austria", "Швеция": "Sweden", "Германия": "Germany" },
};

const DIFFICULTY: Record<Lang, Record<Difficulty, string>> = {
  ru: { "Легко": "Легко", "Средне": "Средне" },
  kk: { "Легко": "Оңай", "Средне": "Орташа" },
  en: { "Легко": "Easy", "Средне": "Medium" },
};

const PRESET_NAMES: Record<Exclude<Lang, "ru">, Record<string, string>> = {
  kk: { student: "Студент жиынтығы", breakfast: "Таңғы ас", dacha: "Саяжай", baking: "Пісіруге", soup: "Сорпа жиынтығы", sport: "Дұрыс тамақ / Спорт" },
  en: { student: "Student set", breakfast: "Breakfast", dacha: "Country house", baking: "For baking", soup: "Soup set", sport: "Healthy / Sport" },
};

// Единицы измерения: [регулярка по-русски, каз, англ]. Порядок важен: длинные раньше коротких.
const UNITS: [RegExp, string, string][] = [
  [/ст\.\s*л\./g, "ас қ.", "tbsp"],
  [/ч\.\s*л\./g, "шай қ.", "tsp"],
  [/шт\./g, "дана", "pcs"],
  [/по вкусу/g, "дәміне қарай", "to taste"],
  [/для подачи/g, "ұсыну үшін", "to serve"],
  [/для жарки/g, "қуыруға", "for frying"],
  [/для формы/g, "қалыпқа", "for the pan"],
  [/щепотка/g, "бір шымшым", "a pinch"],
  [/пучок/g, "бір байлам", "a bunch"],
  [/зубчика|зубчик/g, "тісше", "cloves"],
  [/ломтика|ломтик/g, "тілім", "slices"],
  [/банки|банка/g, "банка", "cans"],
  [/листа|лист/g, "жапырақ", "sheets"],
  [/(\d)\s*кг\b/g, "$1 кг", "$1 kg"],
  [/(\d)\s*мл\b/g, "$1 мл", "$1 ml"],
  [/(\d)\s*г\b/g, "$1 г", "$1 g"],
  [/(\d)\s*л\b/g, "$1 л", "$1 l"],
];

export function localizeAmount(amount: string, lang: Lang): string {
  if (lang === "ru") return amount;
  let s = amount;
  // \b не работает с кириллицей в JS, поэтому для г/мл/кг/л проверяем конец слова вручную.
  for (const [re, k, e] of UNITS) {
    let src = re.source.replace(/\\b/g, "(?![\\p{L}])");
    if (/\p{L}$/u.test(src)) src = `(?:${src})(?![\\p{L}])`;
    s = s.replace(new RegExp(src, "gu"), lang === "kk" ? k : e);
  }
  return s;
}

const fill = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : s;

export function makeI18n(lang: Lang) {
  const d = DICTS[lang];
  const ingMap: Record<string, string> | null = lang === "kk" ? ingKk : lang === "en" ? ingEn : null;
  const recMap: Record<string, string> | null = lang === "kk" ? recKk : lang === "en" ? recEn : null;
  return {
    lang,
    t: (key: TKey, vars?: Record<string, string | number>) => fill(d[key], vars),
    ing: (i: Pick<Ingredient, "id" | "name"> | undefined, fallbackId = "") =>
      (i && ingMap?.[i.id]) || i?.name || fallbackId,
    title: (r: Pick<Recipe, "id" | "title">) => recMap?.[r.id] ?? r.title,
    cat: (c: Category) => (lang === "ru" ? c : CATEGORY_NAMES[lang][c]),
    cuisine: (c: CuisineId) => CUISINE_NAMES[lang][c],
    country: (c: string) => (lang === "ru" ? c : COUNTRIES[lang][c] ?? c),
    difficulty: (x: Difficulty) => DIFFICULTY[lang][x],
    preset: (id: string, ruName: string) => (lang === "ru" ? ruName : PRESET_NAMES[lang][id] ?? ruName),
    amount: (a: string) => localizeAmount(a, lang),
    speech: LANGS.find((l) => l.id === lang)!.speech,
    locale: lang === "kk" ? "kk-KZ" : lang === "en" ? "en-GB" : "ru-RU",
  };
}
export type I18n = ReturnType<typeof makeI18n>;

/** Все переводы названий продуктов — для распознавания голоса на любом языке. */
export const INGREDIENT_NAME_MAPS: Record<string, string>[] = [ingKk, ingEn];

const Ctx = createContext<I18n>(makeI18n("ru"));

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => makeI18n(lang), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
