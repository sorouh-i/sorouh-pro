"use client";
import { useEffect } from "react";

/**
 * يسجل الـ Service Worker من داخل useEffect.
 * بديل آمن عن Script في Next 16.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch((e) => {
      console.warn("SW registration failed:", e);
    });
  }, []);

  return null;
}
