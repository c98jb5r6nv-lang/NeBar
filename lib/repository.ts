// Слой доступа к данным. Сейчас читает JSON-сиды, при переходе на PostgreSQL
// меняется только реализация этих функций (см. db/schema.sql и README).

import ingredientsData from "@/data/ingredients.json";
import recipesData from "@/data/recipes.json";
import type { Ingredient, Recipe } from "./types";

export async function getIngredients(): Promise<Ingredient[]> {
  return ingredientsData as Ingredient[];
}

export async function getRecipes(): Promise<Recipe[]> {
  return recipesData as Recipe[];
}
