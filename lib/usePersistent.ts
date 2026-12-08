"use client";

import { useEffect, useState } from "react";

/**
 * useState, который запоминается в localStorage этого браузера.
 * Значение читается после монтирования, чтобы не ломать серверный рендер.
 * Если хранилище недоступно (приватный режим, песочница), всё работает без сохранения.
 */
export function usePersistent<T>(key: string, initial: T, validate?: (v: unknown) => v is T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) {
        const parsed: unknown = JSON.parse(raw);
        if (!validate || validate(parsed)) setValue(parsed as T);
      }
    } catch {
      /* хранилище недоступно */
    }
    setLoaded(true);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* не сохраняем */
    }
  }, [key, value, loaded]);

  return [value, setValue] as const;
}

export const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
