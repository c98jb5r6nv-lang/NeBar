// NeBar service worker: сайт открывается и без интернета (на даче, в дороге).
// Файл собирается standalone/build.mjs: VERSION и списки файлов подставляются при сборке.
const VERSION = "__VERSION__";
const CORE = __CORE__;
const PHOTOS = __PHOTOS__;
const CACHE = `nebar-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    // Фото — по одному и без падения: если какое-то не скачалось, остальное всё равно работает.
    await Promise.all(PHOTOS.map((p) => cache.add(p).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("nebar-") && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  // Страница: сначала сеть (чтобы видеть обновления), без сети — сохранённая копия.
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        // no-cache: не берём страницу из HTTP-кэша браузера (GitHub Pages кэширует на 10 минут).
        const res = await fetch(req.url, { cache: "no-cache", credentials: "same-origin" });
        const cache = await caches.open(CACHE);
        cache.put("index.html", res.clone()).catch(() => {});
        return res;
      } catch {
        return (await caches.match("index.html")) || (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }
  // Скрипт, фото, иконки: сначала кэш, потом сеть (и докладываем в кэш).
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone()).catch(() => {});
    return res;
  })());
});
