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

const html = fs.readFileSync(path.join(root, "standalone/template.html"), "utf8").replace("/*CSS*/", () => css);
fs.writeFileSync(path.join(out, "index.html"), html);
fs.cpSync(path.join(root, "public/photos"), path.join(out, "photos"), { recursive: true });
for (const f of fs.readdirSync(out)) console.log(`${f}\t${(fs.statSync(path.join(out, f)).size / 1024).toFixed(0)} KB`);
