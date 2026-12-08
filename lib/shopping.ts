// Список покупок: чистые функции, чтобы их было легко тестировать.

export interface ShopItem {
  /** id продукта из справочника. */
  id: string;
  /** Для каких блюд нужен (id рецептов). */
  for: string[];
  done: boolean;
}

export const isShopList = (v: unknown): v is ShopItem[] =>
  Array.isArray(v) &&
  v.every((x) => x && typeof x.id === "string" && Array.isArray(x.for) && typeof x.done === "boolean");

/** Добавляет продукты для рецепта; уже купленное снова становится «нужно купить». */
export function addToShopping(list: ShopItem[], ids: readonly string[], recipeId: string): ShopItem[] {
  const next = list.map((i) => ({ ...i, for: [...i.for] }));
  for (const id of ids) {
    const found = next.find((i) => i.id === id);
    if (found) {
      if (!found.for.includes(recipeId)) found.for.push(recipeId);
      found.done = false;
    } else next.push({ id, for: [recipeId], done: false });
  }
  return next;
}

/** Текст для WhatsApp / буфера обмена. */
export function shoppingText(list: ShopItem[], title: string, name: (id: string) => string): string {
  const lines = list.filter((i) => !i.done).map((i) => `• ${name(i.id)}`);
  return [title, ...lines].join("\n");
}

export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
