export interface Preset {
  id: string;
  name: string;
  icon: string;
  ingredient_ids: string[];
}

export const PRESETS: Preset[] = [
  { id: "student", name: "Набор студента", icon: "🎓", ingredient_ids: ["eggs", "pasta", "cheese", "sausages"] },
  { id: "breakfast", name: "Завтрак", icon: "🍳", ingredient_ids: ["eggs", "milk", "butter", "bread", "cheese", "oats"] },
  { id: "dacha", name: "Дача", icon: "🏡", ingredient_ids: ["potato", "onion", "cucumber", "tomato", "greens", "sour-cream", "mushrooms"] },
  { id: "baking", name: "Для выпечки", icon: "🧁", ingredient_ids: ["eggs", "flour", "milk", "butter", "kefir", "apple"] },
  { id: "soup", name: "Суповой набор", icon: "🍲", ingredient_ids: ["potato", "onion", "carrot", "cabbage", "beet", "beef", "tomato", "garlic", "tomato-paste"] },
  { id: "sport", name: "ПП / Спорт", icon: "💪", ingredient_ids: ["chicken-fillet", "rice", "buckwheat", "eggs", "cottage-cheese", "avocado"] },
];
