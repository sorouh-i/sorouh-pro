"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Wallet,
  ArrowRightLeft,
  Bell,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/lib/preferences-context";

const navItems = [
  {
    href: "/app/dashboard",
    label: "الرئيسية",
    labelEn: "Home",
    icon: LayoutGrid,
  },
  {
    href: "/app/bank-accounts",
    label: "المحفظة",
    labelEn: "Wallet",
    icon: Wallet,
  },
  {
    href: "/app/transactions",
    label: "العمليات",
    labelEn: "Transactions",
    icon: ArrowRightLeft,
  },
  {
    href: "/app/messages",
    label: "الإشعارات",
    labelEn: "Notifications",
    icon: Bell,
  },
  {
    href: "/app/settings",
    label: "الحساب",
    labelEn: "Account",
    icon: User,
  },
];

export function BottomNav() {
  const pathname = usePathname();
  const { language } = usePreferences();

  const isArabic = language === "ar";

  return (
    <nav
      dir={isArabic ? "rtl" : "ltr"}
      aria-label={isArabic ? "التنقل الرئيسي" : "Main navigation"}
      className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-slate-200 bg-white px-2 py-2 pb-safe dark:border-slate-700 dark:bg-slate-900 md:hidden shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]"
    >
      {navItems.map((item) => {
        const isActive =
          pathname === item.href ||
          pathname.startsWith(item.href + "/");

        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center w-full gap-1 py-1 rounded-lg transition-colors",
              isActive
                ? "text-emerald-600 dark:text-emerald-500"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200",
            )}
          >
            <div
              className={cn(
                "flex items-center justify-center rounded-full p-2 transition-all",
                isActive ? "bg-emerald-50 dark:bg-emerald-900/30" : "",
              )}
            >
              <Icon
                className={cn(
                  "h-6 w-6",
                  isActive ? "stroke-[2.75px]" : "stroke-[2.25px]",
                )}
              />
            </div>

            <span className="text-[11px] font-medium">
              {isArabic ? item.label : item.labelEn}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}