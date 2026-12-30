"use client";
import { useState, useEffect } from "react";

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Date);
}

export function useLocalStore<T>(key: string, initial: T) {
  const [data, setData] = useState<T>(initial);

  useEffect(() => {
    // دالة القراءة
    const readStorage = () => {
      try {
        const stored = localStorage.getItem(key);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (isPlainObject(parsed) && isPlainObject(initial)) {
            setData({ ...initial, ...parsed } as T);
          } else {
            setData(parsed as T);
          }
        }
      } catch {}
    };

    // قراءة أولية
    readStorage();

    // الاستماع لتحديثات التبويبات الأخرى
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key) readStorage();
    };

    // ✨ الاستماع للإشارة المخصصة (لتحديث نفس التبويب فوراً)
    const handleCustomUpdate = () => readStorage();

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("localStoreUpdated", handleCustomUpdate);
    
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("localStoreUpdated", handleCustomUpdate);
    };
  }, [key]); // تم إزالة initial لتجنب إعادة التصيير اللانهائي

  function save(next: T | ((prev: T) => T)) {
    setData((prev) => {
      const value = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      try {
        localStorage.setItem(key, JSON.stringify(value));
        window.dispatchEvent(new Event("localStoreUpdated")); // ✨ إرسال إشارة عند الحفظ
      } catch {}
      return value;
    });
  }

  return { data, save };
}