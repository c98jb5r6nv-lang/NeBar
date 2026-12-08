// Пересчитывает КБЖУ всех рецептов по составу (lib/nutrition.ts) и записывает
// calories/protein/fat/carbs в data/recipes.json. Запуск: npm run nutrition
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = path.join(os.tmpdir(), `nebar-nutrition-${process.pid}.mjs`);
await esbuild.build({ entryPoints: [path.join(root, "lib/nutrition.ts")], bundle: true, format: "esm", platform: "node", alias: { "@": root }, outfile: tmp, logLevel: "warning" });
const { recipeMacros } = await import(pathToFileURL(tmp).href);
fs.rmSync(tmp);

const file = path.join(root, "data/recipes.json");
const recipes = JSON.parse(fs.readFileSync(file, "utf8"));
for (const r of recipes) {
  const m = recipeMacros(r);
  r.calories = m.kcal;
  r.protein = m.protein;
  r.fat = m.fat;
  r.carbs = m.carbs;
}
fs.writeFileSync(file, JSON.stringify(recipes, null, 2) + "\n");
console.log(`КБЖУ пересчитано для ${recipes.length} рецептов`);
