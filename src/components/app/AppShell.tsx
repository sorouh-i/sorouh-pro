"use client";
import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { UserMenu } from "./UserMenu";
import { NotificationBell } from "./NotificationBell";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { AIChatWidget } from "@/components/ui/AIChatWidget";
import { CurrencyProvider } from "@/lib/currency-context";
import { BottomNav } from "./BottomNav";
import { usePreferences } from "@/lib/preferences-context";
import { LiveDataSessionProvider } from "@/lib/use-live-data";

export function AppShell({
  children,
  user,
  permissions,
}: {
  children: React.ReactNode;
  user: any;
  permissions: any;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { language } = usePreferences();

  const isArabic = language === "ar";

  return (
    <LiveDataSessionProvider scope={user.supabaseId || user.email}>
    <div
      className="flex min-h-screen bg-surface transition-colors"
      dir={isArabic ? "rtl" : "ltr"}
    >
      {/* Desktop Sidebar */}
      <Sidebar permissions={permissions} />

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[100] md:hidden">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileOpen(false)}
          />

          {/* Drawer */}
          <div
            className={`absolute inset-y-0 ${
              isArabic ? "right-0" : "left-0"
            } flex w-72 max-w-[80vw] flex-col bg-slate-900 shadow-2xl animate-in slide-in-from-right duration-200`}
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <div className="flex items-center gap-2">
                <Logo size={32} />
                <span className="font-bold text-white">
                  {isArabic ? "صروح الاستثمار" : "SOROUH INVESTMENT"}
                </span>
              </div>

              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label={isArabic ? "إغلاق القائمة" : "Close menu"}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sidebar Content inside drawer */}
            <div className="flex-1 overflow-y-auto p-2">
              <Sidebar
                permissions={permissions}
                isMobile
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={isArabic ? "فتح القائمة" : "Open menu"}
            >
              <Menu className="h-5 w-5" />
            </button>

            <span className="hidden text-sm font-medium text-slate-500 dark:text-slate-400 md:block">
              {isArabic ? "لوحة المدير" : "Manager Dashboard"}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <NotificationBell />
            <UserMenu user={user} />
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Bottom Navigation Mobile */}
      <BottomNav />

      <CurrencyProvider>
        <AIChatWidget />
      </CurrencyProvider>
    </div>
    </LiveDataSessionProvider>
  );
}