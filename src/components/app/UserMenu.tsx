
"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { User, Settings, LogOut, ChevronDown, Loader2 } from "lucide-react";
import {
  notifyAuthSessionChanged,
  stopAllLiveData,
} from "@/lib/use-live-data";
import { usePreferences } from "@/lib/preferences-context";

export function UserMenu({
  user,
}: {
  user: { name?: string; email: string; role: string };
}) {
  const { language } = usePreferences();
  const isArabic = language === "ar";

  const [open, setOpen] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const response = await fetch("/api/portal/profile", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (!cancelled) {
          setAvatar(
            typeof data?.investor?.avatar === "string"
              ? data.investor.avatar
              : null,
          );
        }
      } catch {
        // Keep the neutral avatar fallback when the profile is unavailable.
      }
    };

    void loadProfile();
    window.addEventListener("avatarUpdated", loadProfile);

    return () => {
      cancelled = true;
      window.removeEventListener("avatarUpdated", loadProfile);
    };
  }, [user.email]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        ref.current &&
        !ref.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const initial = (user.name || user.email)[0].toUpperCase();
  const isManager = user.role === "manager";

  const displayName =
    user.name ||
    (isManager
      ? isArabic
        ? "مدير النظام"
        : "System Manager"
      : isArabic
        ? "مستثمر"
        : "Investor");

  const roleLabel = isManager
    ? isArabic
      ? "مدير"
      : "Manager"
    : isArabic
      ? "مستثمر"
      : "Investor";

  const roleColor = isManager
    ? "bg-blue-100 text-blue-700"
    : "bg-emerald-100 text-emerald-700";

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore the error; navigation is more important.
    }

    notifyAuthSessionChanged();
    stopAllLiveData();

    window.location.href = "/login";
  }

  return (
    <div
      className="relative"
      ref={ref}
      dir={isArabic ? "rtl" : "ltr"}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full p-1 transition hover:bg-slate-100 focus:outline-none"
        aria-label={isArabic ? "قائمة المستخدم" : "User menu"}
        aria-expanded={open}
      >
        {avatar ? (
          <img
            src={avatar}
            alt={isArabic ? "الصورة الشخصية" : "Profile picture"}
            className="h-9 w-9 rounded-full object-cover border border-slate-200 shadow-sm"
          />
        ) : (
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${roleColor}`}
          >
            {initial}
          </div>
        )}

        <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" />
      </button>

      {open && (
        <div
          className={`absolute ${
            isArabic ? "left-0" : "right-0"
          } top-12 z-50 w-60 rounded-xl border border-slate-200 bg-white py-2 shadow-xl`}
        >
          <div
            className={`border-b border-slate-100 px-4 py-2 ${
              isArabic ? "text-right" : "text-left"
            }`}
          >
            <p className="text-sm font-medium text-slate-900 truncate">
              {displayName}
            </p>

            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500 truncate" dir="ltr">
                {user.email}
              </p>

              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${roleColor}`}
              >
                {roleLabel}
              </span>
            </div>
          </div>

          <div className={`p-1 ${isArabic ? "text-right" : "text-left"}`}>
            {isManager ? (
              <Link
                href="/app/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Settings className="h-4 w-4 shrink-0" />
                {isArabic
                  ? "الإعدادات والملف الشخصي"
                  : "Settings & Profile"}
              </Link>
            ) : (
              <Link
                href="/portal/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <User className="h-4 w-4 shrink-0" />
                {isArabic ? "الملف الشخصي" : "Profile"}
              </Link>
            )}
          </div>

          <div
            className={`border-t border-slate-100 p-1 ${
              isArabic ? "text-right" : "text-left"
            }`}
          >
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              ) : (
                <LogOut className="h-4 w-4 shrink-0" />
              )}

              {loggingOut
                ? isArabic
                  ? "جارٍ تسجيل الخروج..."
                  : "Signing out..."
                : isArabic
                  ? "تسجيل الخروج"
                  : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
