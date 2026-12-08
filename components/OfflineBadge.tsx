"use client";

import { useEffect, useState } from "react";

/** Плашка «нет интернета» в шапке. Сам сайт при этом работает из кэша (sw.js). */
export default function OfflineBadge({ text }: { text: string }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const upd = () => setOffline(!navigator.onLine);
    upd();
    window.addEventListener("online", upd);
    window.addEventListener("offline", upd);
    return () => {
      window.removeEventListener("online", upd);
      window.removeEventListener("offline", upd);
    };
  }, []);
  if (!offline) return null;
  return <p role="status" className="col-span-3 rounded-full bg-emerald-900/40 px-3 py-1 text-center text-xs font-semibold text-white">📴 {text}</p>;
}
