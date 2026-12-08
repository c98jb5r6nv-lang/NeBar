// Автономная версия сайта: та же логика и интерфейс, но без сервера.
// Собирается командой `npm run build:static` в папку dist-static/ —
// её можно выложить на любой статический хостинг (GitHub Pages, Netlify и т.п.).
import { createRoot } from "react-dom/client";
import FridgeApp from "@/components/FridgeApp";
import ingredients from "@/data/ingredients.json";
import recipes from "@/data/recipes.json";
import type { Ingredient, Recipe } from "@/lib/types";

createRoot(document.getElementById("root")!).render(
  <FridgeApp ingredients={ingredients as Ingredient[]} recipes={recipes as Recipe[]} />,
);
