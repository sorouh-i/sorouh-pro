"use client";

import { Languages } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";

/** A compact global language control available on public, manager, and investor pages. */
export function LanguageSwitcher() {
  const { language, setLanguage } = usePreferences();
  const isArabic = language === "ar";

  return (
    <button
      type="button"
      onClick={() => setLanguage(isArabic ? "en" : "ar")}
      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
      aria-label={isArabic ? "التبديل إلى اللغة الإنجليزية" : "Switch language to Arabic"}
      title={isArabic ? "English" : "العربية"}
      data-no-translate
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span>{isArabic ? "English" : "العربية"}</span>
    </button>
  );
}