import FridgeApp from "@/components/FridgeApp";
import { getIngredients, getRecipes } from "@/lib/repository";

export default async function Page() {
  const [ingredients, recipes] = await Promise.all([getIngredients(), getRecipes()]);
  return <FridgeApp ingredients={ingredients} recipes={recipes} />;
}
