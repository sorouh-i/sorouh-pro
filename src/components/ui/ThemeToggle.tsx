"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";

export function ThemeToggle() {
  const { theme, setTheme } = usePreferences();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches) ||
    (!mounted &&
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"));

  function toggle() {
    setTheme(isDark ? "light" : "dark");
  }

  // قبل mount: أيقونة ثابتة (Moon) لتطابق الخادم والمتصفح
  if (!mounted) {
    return (
      <button
        onClick={toggle}
        className="rounded-lg p-2 text-ink-secondary hover:bg-surface-muted transition"
        aria-label="تبديل الثيم"
        title="تبديل الثيم"
        aria-pressed={false}
      >
        <Moon className="h-5 w-5" />
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      className="rounded-lg p-2 text-ink-secondary hover:bg-surface-muted transition"
      aria-label={isDark ? "الوضع النهاري" : "الوضع الليلي"}
      title={isDark ? "الوضع النهاري" : "الوضع الليلي"}
      aria-pressed={isDark}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}