"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserMenu } from "@/components/app/UserMenu";
import { NotificationBell } from "@/components/app/NotificationBell";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { AIChatWidget } from "@/components/ui/AIChatWidget";
import {
  LayoutDashboard, Wallet, FileText, Bell, User, Menu, Loader2,
  FolderOpen, MessageSquare, X, PieChart, Calculator, ArrowRightLeft,
  LogOut, Copy, Check, CircleHelp, History
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CurrencyProvider } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import { LiveDataSessionProvider } from "@/lib/use-live-data";
import { FEATURES } from "@/lib/features";

type PortalUser = { email: string; role: string; name?: string; supabaseId?: string };
type InvestorProfile = { id?: string; name?: string; email?: string; publicUserId?: string; avatar?: string | null; coverImage?: string | null };

const items = [
  { href: "/portal/dashboard", label: "لوحة التحكم", en: "Dashboard", icon: LayoutDashboard },
  { href: "/portal/portfolio", label: "محفظتي", en: "My Portfolio", icon: Wallet },
  { href: "/portal/distributions", label: "الأرباح والتوزيعات", en: "Profits & Distributions", icon: PieChart },
  { href: "/portal/calculator", label: "الحاسبة", en: "Calculator", icon: Calculator },
  { href: "/portal/requests", label: "طلباتي والحركات", en: "Requests & Transactions", icon: ArrowRightLeft },
  { href: "/portal/transactions", label: "سجل الحركات", en: "Financial History", icon: History },
  { href: "/portal/documents", label: "المستندات", en: "Documents", icon: FolderOpen },
  { href: "/portal/messages", label: "الرسائل", en: "Messages", icon: MessageSquare },
  { href: "/portal/notifications", label: "الإشعارات", en: "Notifications", icon: Bell },
  { href: "/portal/profile", label: "الملف الشخصي", en: "Profile", icon: User },
];

const bottomNavItems = [
  { href: "/portal/dashboard", label: "الرئيسية", en: "Home", icon: LayoutDashboard },
  { href: "/portal/portfolio", label: "المحفظة", en: "Portfolio", icon: Wallet },
  { href: "/portal/requests", label: "العمليات", en: "Transactions", icon: ArrowRightLeft },
  { href: "/portal/notifications", label: "الإشعارات", en: "Notifications", icon: Bell },
  { href: "/portal/profile", label: "الحساب", en: "Account", icon: User },
];

function PortalBrand() {
  return (
    <span className="sorouh-brand" aria-label="صروح الاستثمار SOROUH">
      <img
        src="/logo.webp"
        alt="صروح الاستثمار"
        className="sorouh-brand-mark h-9 w-9 object-contain"
      />
      <span className="sorouh-brand-copy">
        <strong>صروح</strong>
        <small>SOROUH</small>
      </span>
    </span>
  );
}

export function PortalShell({ children, user }: { children: React.ReactNode; user: PortalUser }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [hasMounted, setHasMounted] = useState(false);
  const [profile, setProfile] = useState<InvestorProfile>({ email: user.email, name: user.name });
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { language, theme } = usePreferences();
  const isArabic = language === "ar";
  const isDarkTheme = theme === "dark" || (theme === "system" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => { setHasMounted(true); }, []);

  useEffect(() => {
    if (!hasMounted) return;
    let cancelled = false;
    const loadProfile = async () => {
      try {
        const response = await fetch("/api/portal/profile", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled && data?.investor) {
          setProfile({ ...data.investor, email: data.investor.email || user.email });
          setCoverImage(typeof data.investor.coverImage === "string" ? data.investor.coverImage : null);
        }
      } catch { /* The server profile is retried on the next navigation/session. */ }
    };
    void loadProfile();
    const syncAvatar = () => { void loadProfile(); };
    const syncCover = () => { void loadProfile(); };
    window.addEventListener("avatarUpdated", syncAvatar);
    window.addEventListener("coverUpdated", syncCover);
    window.addEventListener("storage", syncCover);
    return () => {
      cancelled = true;
      window.removeEventListener("avatarUpdated", syncAvatar);
      window.removeEventListener("coverUpdated", syncCover);
      window.removeEventListener("storage", syncCover);
    };
  }, [hasMounted, user.email]);

  useEffect(() => {
    if (!hasMounted) return;
    let cancelled = false;
    async function checkStatus() {
      try {
        const res = await fetch("/api/auth/status", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (data.status === "active") {
          setIsChecking(false);
          if (pathname === "/portal/pending" || pathname === "/portal/suspended") router.replace("/portal/dashboard");
        } else if (data.status === "pending") {
          if (pathname !== "/portal/pending") router.replace("/portal/pending");
          else setIsChecking(false);
        } else if (data.status === "suspended") {
          if (pathname !== "/portal/suspended") router.replace("/portal/suspended");
          else setIsChecking(false);
        } else router.replace("/login");
      } catch { if (!cancelled) router.replace("/login"); }
    }
    void checkStatus();
    return () => { cancelled = true; };
  }, [hasMounted, pathname, router]);

  if (!hasMounted || isChecking) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-900">
      <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
    </div>
  );

  const isSuspended = pathname === "/portal/suspended";
  const isPending = pathname === "/portal/pending";
  const displayName = profile.name || user.name || (isArabic ? "المستثمر" : "Investor");
  const avatar = profile.avatar || null;
  const publicId = profile.publicUserId || "";

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch { /* Continue to login. */ }
    window.location.href = "/login";
  }

  async function copyPublicId() {
    if (!publicId) return;
    try { await navigator.clipboard.writeText(publicId); setCopiedId(true); window.setTimeout(() => setCopiedId(false), 1600); } catch { /* Clipboard permissions may be unavailable. */ }
  }

  const sidebar = (
    <div className="sorouh-sidebar flex h-full flex-col bg-surface-panel text-ink">
      <Link href="/portal/dashboard" onClick={() => setMobileOpen(false)} className="sorouh-sidebar-brand px-5 pb-3 pt-5">
        <PortalBrand />
      </Link>

      <Link href="/portal/profile" onClick={() => setMobileOpen(false)} className="relative mx-4 mt-4 block overflow-hidden rounded-2xl border border-line bg-brand-800 shadow-sm">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={
            coverImage
              ? {
                  backgroundImage: `linear-gradient(180deg, rgba(8,35,34,.62) 0%, rgba(8,35,34,.88) 100%), url(${coverImage})`,
                }
              : {
                  backgroundImage: "linear-gradient(135deg,#1c6660,#102b2a)",
                }
          }
        />
        <div className="relative p-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-white/70 bg-emerald-500 shadow-lg">
              {avatar ? (
                <img src={avatar} alt="الصورة الشخصية" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-lg font-extrabold text-white">
                  {displayName.charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white drop-shadow">{displayName}</p>
              <p className="flex items-center gap-1.5 truncate text-[11px] text-teal-100/90">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                {isArabic ? "المستثمر" : "Investor"}
              </p>
            </div>
          </div>
          <p className="mt-3 truncate text-[11px] text-white/90 drop-shadow" dir="ltr">
            {profile.email || user.email}
          </p>
          {publicId && (
            <button
              type="button"
              onClick={copyPublicId}
              className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-md border border-white/15 bg-black/30 px-2 py-1 text-[10px] text-teal-50 hover:bg-black/45"
              title={isArabic ? "نسخ معرّف الحساب" : "Copy account ID"}
            >
              <span className="truncate" dir="ltr">UID: {publicId}</span>
              {copiedId ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
            </button>
          )}
        </div>
      </Link>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-2 text-[10px] font-bold tracking-wider text-ink-tertiary">
          {isArabic ? "القائمة الرئيسية" : "MAIN MENU"}
        </p>
        {items
          .filter((item) => FEATURES.calculator || item.href !== "/portal/calculator")
          .map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/portal/dashboard" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition",
                  active
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-950/20"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                )}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                <span>{isArabic ? item.label : item.en}</span>
              </Link>
            );
          })}
        <Link
          href="/portal/profile"
          onClick={() => setMobileOpen(false)}
          className="mt-3 flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <CircleHelp className="h-[18px] w-[18px] shrink-0" />
          <span>{isArabic ? "المساعدة والدعم" : "Help & Support"}</span>
        </Link>
      </nav>

      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-500/15"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {loggingOut
            ? isArabic ? "جارٍ تسجيل الخروج..." : "Signing out..."
            : isArabic ? "تسجيل الخروج" : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <LiveDataSessionProvider scope={user.supabaseId || user.email}>
      <CurrencyProvider>
        <div
          data-sorouh-portal="true"
          data-sorouh-theme={isDarkTheme ? "dark" : "light"}
          className="sorouh-portal min-h-screen bg-slate-50 transition-colors dark:bg-slate-950"
          dir={isArabic ? "rtl" : "ltr"}
          lang={isArabic ? "ar" : "en"}
        >
          {!isSuspended && !isPending && (
            <aside className="fixed inset-y-0 start-0 z-40 hidden w-[286px] xl:block">{sidebar}</aside>
          )}
          {!isSuspended && !isPending && mobileOpen && (
            <div className="fixed inset-0 z-[100] xl:hidden">
              <button
                aria-label={isArabic ? "إغلاق القائمة" : "Close menu"}
                className="absolute inset-0 bg-black/55 backdrop-blur-sm"
                onClick={() => setMobileOpen(false)}
              />
              <aside className="absolute inset-y-0 start-0 w-[286px] max-w-[88vw] shadow-2xl">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={isArabic ? "إغلاق القائمة" : "Close menu"}
                  className="absolute end-3 top-3 z-10 rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted"
                >
                  <X className="h-5 w-5" />
                </button>
                {sidebar}
              </aside>
            </div>
          )}
          <div className={cn("min-h-screen", !isSuspended && !isPending && "xl:ps-[286px]")}>
            <header className="sorouh-portal-header sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 sm:px-4 md:px-6">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                {!isSuspended && !isPending && (
                  <button
                    type="button"
                    className="sorouh-menu-trigger rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 xl:hidden"
                    onClick={() => setMobileOpen(true)}
                    aria-label={isArabic ? "فتح القائمة" : "Open menu"}
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                )}
                <Link href="/portal/dashboard" className="flex min-w-0 items-center">
                  <PortalBrand />
                </Link>
              </div>
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <LanguageSwitcher />
                <ThemeToggle />
                <NotificationBell />
                <div className="hidden sm:block">
                  <UserMenu user={{ ...user, name: displayName }} />
                </div>
              </div>
            </header>

            <main
              data-portal-path={pathname}
              className={
                isSuspended || isPending
                  ? "sorouh-portal-main min-h-[calc(100vh-76px)]"
                  : "sorouh-portal-main min-h-[calc(100vh-76px)] p-3 pb-24 sm:p-4 sm:pb-24 md:p-6 md:pb-8"
              }
            >
              {children}
            </main>
            {!isSuspended && !isPending && <AIChatWidget />}
          </div>

          {!isSuspended && !isPending && (
            <nav className="sorouh-bottom-nav fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 pb-safe shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 xl:hidden">
              <div className="flex h-[68px] items-center justify-around px-2">
                {bottomNavItems.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex h-full w-16 flex-col items-center justify-center gap-1.5",
                        active
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-500 dark:text-slate-400"
                      )}
                    >
                      <item.icon className="h-6 w-6" />
                      <span className="text-[11px] font-medium">
                        {isArabic ? item.label : item.en}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>
          )}
        </div>
      </CurrencyProvider>
    </LiveDataSessionProvider>
  );
}
