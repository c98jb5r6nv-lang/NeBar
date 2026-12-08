// Собирает автономную версию в dist-static/: index.html (со встроенным CSS) + app.js.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "dist-static");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(root, "standalone/entry.tsx")],
  bundle: true, minify: true, format: "iife", target: "es2020",
  jsx: "automatic", alias: { "@": root },
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning", logOverride: { "unsupported-directive": "silent" },
  outfile: path.join(out, "app.js"),
});

const cssFile = path.join(out, "app.css");
const cli = path.join(root, "node_modules/@tailwindcss/cli/dist/index.mjs");
execFileSync(process.execPath, [cli, "-i", path.join(root, "app/globals.css"), "-o", cssFile, "--minify"], { cwd: root, stdio: "inherit" });
const css = fs.readFileSync(cssFile, "utf8");
fs.rmSync(cssFile);

// Имя app.<хэш>.js: после каждого обновления браузер гарантированно скачает новую версию, а не старую из кэша.
const js = fs.readFileSync(path.join(out, "app.js"));
const hash = (await import("node:crypto")).createHash("sha256").update(js).digest("hex").slice(0, 10);
fs.renameSync(path.join(out, "app.js"), path.join(out, `app.${hash}.js`));
const html = fs.readFileSync(path.join(root, "standalone/template.html"), "utf8")
  .replace("/*CSS*/", () => css)
  .replace('src="app.js"', `src="app.${hash}.js"`);
fs.writeFileSync(path.join(out, "index.html"), html);
fs.cpSync(path.join(root, "public/photos"), path.join(out, "photos"), { recursive: true });
fs.cpSync(path.join(root, "public/icons"), path.join(out, "icons"), { recursive: true });
// Манифест с относительными путями: работает и в корне домена, и в подпапке (GitHub Pages /nebar/).
fs.writeFileSync(path.join(out, "manifest.webmanifest"), JSON.stringify({
  name: "NeBar — что приготовить?", short_name: "NeBar", start_url: "./", scope: "./", display: "standalone",
  background_color: "#fafaf9", theme_color: "#059669", lang: "ru",
  icons: [
    { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2));
// Офлайн-режим: service worker со списком всех файлов сайта.
const photos = fs.readdirSync(path.join(out, "photos")).map((f) => `photos/${f}`);
const core = ["./", "index.html", `app.${hash}.js`, "manifest.webmanifest", ...fs.readdirSync(path.join(out, "icons")).map((f) => `icons/${f}`)];
const version = (await import("node:crypto")).createHash("sha256").update(html).update(js).update(photos.join()).digest("hex").slice(0, 10);
fs.writeFileSync(path.join(out, "sw.js"), fs.readFileSync(path.join(root, "standalone/sw.template.js"), "utf8")
  .replace("__VERSION__", version)
  .replace("__CORE__", JSON.stringify(core))
  .replace("__PHOTOS__", JSON.stringify(photos)));
for (const f of fs.readdirSync(out)) console.log(`${f}\t${(fs.statSync(path.join(out, f)).size / 1024).toFixed(0)} KB`);
