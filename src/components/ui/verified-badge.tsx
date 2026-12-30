"use client";

import { BadgeCheck } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";

export function VerifiedBadge() {
  const { language } = usePreferences();
  const label = language === "ar" ? "موثّق" : "Verified";
  const title = language === "ar"
    ? "تم توثيق هذا الحساب"
    : "This account is verified";

  return (
    <span
      title={title}
      aria-label={title}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
    >
      <BadgeCheck
        className="h-5 w-5 fill-emerald-600 text-white dark:fill-emerald-500"
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}