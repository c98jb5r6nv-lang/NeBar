import type { MetadataRoute } from "next";

// Позволяет добавить сайт на главный экран телефона как приложение.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NeBar — что приготовить из холодильника",
    short_name: "NeBar",
    description: "Отметьте продукты из холодильника и получите рецепты, которые можно приготовить прямо сейчас.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#059669",
    lang: "ru",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
