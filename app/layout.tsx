import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NeBar — что приготовить из холодильника",
  description: "Отметьте продукты из холодильника и получите рецепты, которые можно приготовить прямо сейчас.",
  appleWebApp: { capable: true, title: "NeBar", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#059669",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
