"use client";

import { VerifiedBadge } from "@/components/ui/verified-badge";
import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import {
  Wallet,
  TrendingUp,
  Clock,
  FileText,
  ChevronDown,
  ChevronUp,
  Award,
  Settings,
  Eye,
  EyeOff,
  X,
  Loader2,
  ArrowDownToLine,
  ArrowUpFromLine,
  Send,
  Percent,
  Target,
  LayoutGrid,
  Coins,
  MessageSquare,
  Bell,
  Gift,
  Calendar,
  Check,
} from "lucide-react";

import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { cn } from "@/lib/utils";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import { InstallAppButton } from "@/components/ui/install-app-button";

type WidgetKey =
  | "metrics"
  | "account"
  | "chart"
  | "deals"
  | "actions"
  | "requests";

const DEFAULT_WIDGETS: Record<WidgetKey, boolean> = {
  metrics: true,
  account: true,
  chart: true,
  deals: true,
  actions: true,
  requests: true,
};

function formatActivityDate(dateInput: any, isAr: boolean) {
  const d = new Date(dateInput || Date.now());
  if (Number.isNaN(d.getTime())) return "";

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const period =
    hours >= 12 ? (isAr ? "م" : "PM") : isAr ? "ص" : "AM";

  hours = hours % 12;
  if (hours === 0) hours = 12;

  return `${dd}/${mm}/${yyyy} ${hours}:${minutes} ${period}`;
}

function splitAmountTokens(formatted: string) {
  if (!formatted || formatted === "—") {
    return { currency: "", number: formatted };
  }

  let m = formatted.match(/^(\D+?)\s*([\d,]+(?:\.\d+)?)$/);
  if (m) return { currency: m[1].trim(), number: m[2] };

  m = formatted.match(/^([\d,]+(?:\.\d+)?)\s*(\D+)$/);
  if (m) return { currency: m[2].trim(), number: m[1] };

  return { currency: "", number: formatted };
}

function getDashStatusMeta(
  status: string,
  isAr: boolean,
  variant: "activity" | "requests"
) {
  const commonIconBg = "bg-[#e6f4ed] dark:bg-emerald-500/10";

  if (status === "rejected") {
    return {
      label: isAr ? "مرفوض" : "Rejected",
      amountClass: "text-red-600 dark:text-red-400",
      iconColor: "text-red-600 dark:text-red-400",
      iconBgClass: commonIconBg,
      badgeClass:
        "border border-red-200 bg-red-100 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300",
      circleClass: "bg-red-600 text-white dark:bg-red-500",
      circleIcon: <X className="h-3 w-3" strokeWidth={3} />,
    };
  }

  if (status === "pending") {
    return {
      label:
        variant === "requests"
          ? isAr
            ? "معلق"
            : "Pending"
          : isAr
            ? "قيد المراجعة"
            : "Under review",
      amountClass: "text-blue-600 dark:text-blue-400",
      iconColor: "text-blue-600 dark:text-blue-400",
      iconBgClass: commonIconBg,
      badgeClass:
        "border border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300",
      circleClass: "bg-blue-600 text-white dark:bg-blue-500",
      circleIcon: <Clock className="h-3 w-3" strokeWidth={3} />,
    };
  }

  if (status === "executed") {
    return {
      label: isAr ? "تم التنفيذ" : "Executed",
      amountClass: "text-emerald-700 dark:text-emerald-400",
      iconColor: "text-emerald-700 dark:text-emerald-400",
      iconBgClass: commonIconBg,
      badgeClass:
        "border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
      circleClass: "bg-emerald-600 text-white dark:bg-emerald-500",
      circleIcon: <Check className="h-3 w-3" strokeWidth={3} />,
    };
  }

  return {
    label: isAr ? "معتمد" : "Approved",
    amountClass: "text-emerald-700 dark:text-emerald-400",
    iconColor: "text-emerald-700 dark:text-emerald-400",
    iconBgClass: commonIconBg,
    badgeClass:
      "border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    circleClass: "bg-emerald-600 text-white dark:bg-emerald-500",
    circleIcon: <Check className="h-3 w-3" strokeWidth={3} />,
  };
}

function ActivityItem({
  r,
  isAr,
  money,
  variant,
}: {
  r: any;
  isAr: boolean;
  money: (v: number) => string;
  variant: "activity" | "requests";
}) {
  const theme = getDashStatusMeta(r.status, isAr, variant);
  const isDeposit = r.type === "deposit";
  const isWithdraw = r.type === "withdraw";

  const Icon = isDeposit ? Gift : isWithdraw ? ArrowUpFromLine : FileText;

  const formattedAmount = r.amount ? money(r.amount) : "—";
  const { currency, number } = splitAmountTokens(formattedAmount);

  return (
    <div className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] dark:border-slate-700 dark:bg-[#0f1b2d]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl transition-colors",
              theme.iconBgClass
            )}
          >
            <Icon
              className={cn("h-7 w-7", theme.iconColor)}
              strokeWidth={2.2}
            />
          </div>

          <div className="min-w-0">
            <p className="truncate text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              {isDeposit
                ? isAr
                  ? "طلب إيداع"
                  : "Deposit request"
                : isWithdraw
                  ? isAr
                    ? "طلب سحب"
                    : "Withdrawal request"
                  : r.type}
            </p>

            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Calendar className="h-4 w-4 shrink-0" />
              <span className="tabular-nums">
                {formatActivityDate(r.createdAt, isAr)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <span
            className={cn(
              "inline-flex items-baseline gap-1 text-2xl font-black leading-none tabular-nums sm:text-3xl",
              theme.amountClass
            )}
          >
            <span>{number}</span>
            {currency && (
              <span className="text-[0.55em] font-extrabold">
                {currency}
              </span>
            )}
          </span>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold",
              theme.badgeClass
            )}
          >
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full",
                theme.circleClass
              )}
            >
              {theme.circleIcon}
            </span>
            <span>{theme.label}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export default function PortalDashboard() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const {
    data: metricsData,
    loading,
    lastSync,
    reload,
  } = useLiveData<any>("/api/portal/metrics", 10000);

  const [expandedDeal, setExpandedDeal] = useState<string | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [widgets, setWidgets] =
    useState<Record<WidgetKey, boolean>>(DEFAULT_WIDGETS);
  const [showBalance, setShowBalance] = useState(true);

  const { format: formatCurrency } = useCurrency();

  useEffect(() => {
    const onFocus = () => reload?.();

    const onVisibility = () => {
      if (document.visibilityState === "visible") reload?.();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reload]);

  const money = (value: number) => {
    let formatted = formatCurrency(Number(value) || 0);

    if (formatted === "—") return formatted;

    if (!isAr) {
      formatted = formatted
        .replace(/ر\.?\s*س/g, "SAR")
        .replace(/ريال سعودي/g, "SAR");
    }

    const match = formatted.match(/^(.+?)\s+(\S+)$/);
    return match ? `${match[2]} ${match[1]}` : formatted;
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("dashboard_widgets");

      if (stored) {
        const parsed = JSON.parse(stored);
        setWidgets({ ...DEFAULT_WIDGETS, ...parsed });
      }
    } catch {}
  }, []);

  const toggleWidget = (key: WidgetKey) => {
    setWidgets((prev) => {
      const next = { ...prev, [key]: !prev[key] };

      try {
        localStorage.setItem("dashboard_widgets", JSON.stringify(next));
      } catch {}

      return next;
    });
  };

  const resetWidgets = () => {
    setWidgets(DEFAULT_WIDGETS);

    try {
      localStorage.removeItem("dashboard_widgets");
    } catch {}
  };

  const stats = useMemo(() => {
    if (!metricsData) return null;
    return metricsData.metrics || {};
  }, [metricsData]);

  const requests = useMemo(() => {
    const list = Array.isArray(metricsData?.requests)
      ? [...metricsData.requests]
      : [];

    return list.sort((a: any, b: any) => {
      const ta = new Date(a?.createdAt || 0).getTime();
      const tb = new Date(b?.createdAt || 0).getTime();
      return tb - ta;
    });
  }, [metricsData]);

  if (loading || !metricsData) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-400" />
      </div>
    );
  }

  if (metricsData.error === "suspended") {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-center"
      >
        <p className="font-semibold text-danger">
          {isAr ? "حسابك معلّق" : "Your account is suspended"}
        </p>

        <p className="mt-2 text-sm text-ink-secondary">
          {metricsData.reason}
        </p>
      </div>
    );
  }

  const firstName =
    metricsData.investor?.name?.split(" ")[0] || (isAr ? "بك" : "there");

  const isAccountVerified =
    metricsData.investor?.accountVerified === true;

  const allocation = metricsData?.allocation || [];
  const nextPayout = metricsData?.nextPayout || null;
  const deals = metricsData.deals || [];
  const timeline = metricsData.timeline || [];

  const nav = Number(stats?.nav) || 0;
  const capital = Number(stats?.capital) || 0;
  const roi = Number(stats?.roi) || 0;

  const available = Math.max(
    0,
    Number(stats?.availableBalance ?? stats?.nav ?? 0)
  );

  const accumulatedProfit = nav - capital;

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="mx-auto w-full max-w-5xl space-y-6 pb-8 text-ink"
    >
      {/* HEADER */}
      <div className="flex items-start justify-between gap-3 sm:items-center">
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-extrabold text-ink sm:text-2xl">
            {isAr ? `مرحباً ${firstName} 👋` : `Welcome ${firstName} 👋`}
            {isAccountVerified && <VerifiedBadge />}
          </h1>

          <p className="mt-1 text-sm text-ink-secondary">
            {isAr
              ? "نظرة شاملة على أداء محفظتك."
              : "An overview of your portfolio performance."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LiveSyncIndicator lastSync={lastSync} />

          {false && (
            <button
              onClick={() => setCustomizerOpen(!customizerOpen)}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface-raised/80 px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:border-brand-500/50 hover:bg-surface-muted"
            >
              <Settings className="h-4 w-4" />
              {isAr ? "تخصيص" : "Customize"}
            </button>
          )}

          {false && <InstallAppButton variant="compact" />}
        </div>
      </div>

      {/* CUSTOMIZER */}
      {customizerOpen && (
        <div className="animate-in fade-in slide-in-from-top-2 rounded-2xl border border-brand-500/20 bg-surface-raised p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">
              {isAr ? "تخصيص اللوحة" : "Customize dashboard"}
            </h3>

            <div className="flex items-center gap-2">
              <button
                onClick={resetWidgets}
                className="rounded-lg px-2 py-1 text-[11px] font-medium text-brand-400 transition hover:bg-brand-500/10"
              >
                {isAr ? "استعادة الافتراضي" : "Reset to default"}
              </button>

              <button
                onClick={() => setCustomizerOpen(false)}
                className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              {
                key: "metrics" as WidgetKey,
                label: isAr ? "مقاييس الأداء" : "Performance metrics",
              },
              {
                key: "account" as WidgetKey,
                label: isAr ? "بطاقة الأصول" : "Assets card",
              },
              {
                key: "chart" as WidgetKey,
                label: isAr ? "الرسم البياني" : "Chart",
              },
              {
                key: "deals" as WidgetKey,
                label: isAr ? "تفاصيل الاستثمارات" : "Investment details",
              },
              {
                key: "actions" as WidgetKey,
                label: isAr ? "إجراءات سريعة" : "Quick actions",
              },
              {
                key: "requests" as WidgetKey,
                label: isAr ? "آخر الطلبات" : "Recent requests",
              },
            ].map((w) => (
              <button
                key={w.key}
                onClick={() => toggleWidget(w.key)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition",
                  widgets[w.key]
                    ? "border-brand-500/30 bg-brand-500/10 text-ink"
                    : "border-line bg-surface-muted/40 text-ink-tertiary"
                )}
              >
                {w.label}

                {widgets[w.key] ? (
                  <Eye className="h-4 w-4 text-brand-400" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PREMIUM ASSETS CARD */}
      {widgets.account && (
        <section className="relative isolate overflow-hidden rounded-[28px] border border-on-brand/20 bg-gradient-to-br from-brand-hero-from via-brand-hero-via to-brand-hero-to shadow-float">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-on-brand/5 blur-[70px]" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-64 w-64 rounded-full bg-info/10 blur-[70px]" />

          <div className="relative z-10 p-5 pb-8 sm:p-7 sm:pb-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-on-brand/80">
                <span>
                  {isAr ? "إجمالي الأصول" : "Total portfolio value"}
                </span>

                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="rounded-lg p-1.5 text-on-brand/80 transition hover:bg-on-brand/10 hover:text-on-brand"
                  aria-label={
                    showBalance
                      ? isAr
                        ? "إخفاء الرصيد"
                        : "Hide balance"
                      : isAr
                        ? "إظهار الرصيد"
                        : "Show balance"
                  }
                >
                  {showBalance ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="mt-6">
              <div
                dir="ltr"
                className={cn(
                  "text-[40px] font-black leading-none tracking-tight text-on-brand drop-shadow-lg sm:text-[52px] lg:text-[64px]",
                  isAr ? "text-right" : "text-left"
                )}
              >
                {showBalance ? money(nav) : "••••••"}
              </div>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-on-brand/20 bg-on-brand/10 px-4 py-2">
                <TrendingUp className="h-4 w-4 text-brand-300" />

                <span
                  dir="ltr"
                  className="text-lg font-extrabold text-brand-300"
                >
                  {showBalance
                    ? `${roi >= 0 ? "+" : ""}${roi.toFixed(2)}%`
                    : "••••"}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 border-t border-on-brand/20 pt-5">
              <div className="flex min-w-0 flex-col items-center gap-2 px-1 text-center">
                <span className="text-[10px] font-medium text-on-brand/80 sm:text-xs">
                  {isAr ? "رأس المال المستثمر" : "Invested capital"}
                </span>

                <span
                  dir="ltr"
                  className="text-base font-extrabold leading-tight text-on-brand sm:text-xl"
                >
                  {showBalance ? money(capital) : "••••"}
                </span>
              </div>

              <div className="flex min-w-0 flex-col items-center gap-2 border-x border-on-brand/20 px-1 text-center">
                <span className="text-[10px] font-medium text-on-brand/80 sm:text-xs">
                  {isAr ? "الأرباح المتراكمة" : "Accumulated profits"}
                </span>

                <span
                  dir="ltr"
                  className={cn(
                    "text-base font-extrabold leading-tight sm:text-xl",
                    accumulatedProfit >= 0
                      ? "text-brand-300"
                      : "text-danger"
                  )}
                >
                  {showBalance ? money(accumulatedProfit) : "••••"}
                </span>
              </div>

              <div className="flex min-w-0 flex-col items-center gap-2 px-1 text-center">
                <span className="text-[10px] font-medium text-on-brand/80 sm:text-xs">
                  {isAr ? "المتاح للسحب" : "Available for withdrawal"}
                </span>

                <span
                  dir="ltr"
                  className="text-base font-extrabold leading-tight text-on-brand sm:text-xl"
                >
                  {showBalance ? money(available) : "••••"}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* QUICK ACTIONS */}
      {widgets.actions && (
        <section className="grid grid-cols-4 gap-2 sm:gap-4">
          <Link
            href="/portal/deposit"
            className="group flex min-h-[105px] min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-on-brand/20 bg-gradient-to-b from-brand-cta-from to-brand-cta-to px-1 py-3 text-center shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-float sm:min-h-[145px] sm:gap-3 sm:p-3"
          >
            <ArrowDownToLine className="h-6 w-6 shrink-0 text-on-brand transition group-hover:scale-110 sm:h-8 sm:w-8" />

            <span className="w-full truncate whitespace-nowrap text-[10px] font-bold leading-none tracking-tight text-on-brand sm:text-sm md:text-base">
              {isAr ? "إيداع" : "Deposit"}
            </span>
          </Link>

          <Link
            href="/portal/withdraw"
            className="group flex min-h-[105px] min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface-raised px-1 py-3 text-center shadow-lg transition duration-300 hover:-translate-y-1 hover:border-brand-400/30 sm:min-h-[145px] sm:gap-3 sm:p-3"
          >
            <ArrowUpFromLine className="h-6 w-6 shrink-0 text-brand-400 transition group-hover:scale-110 sm:h-8 sm:w-8" />

            <span className="w-full truncate whitespace-nowrap text-[10px] font-bold leading-none tracking-tight text-ink sm:text-sm md:text-base">
              {isAr ? "سحب" : "Withdraw"}
            </span>
          </Link>

          <Link
            href="/portal/portfolio/print"
            target="_blank"
            className="group flex min-h-[105px] min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface-raised px-1 py-3 text-center shadow-lg transition duration-300 hover:-translate-y-1 hover:border-info/30 sm:min-h-[145px] sm:gap-3 sm:p-3"
          >
            <FileText className="h-6 w-6 shrink-0 text-info transition group-hover:scale-110 sm:h-8 sm:w-8" />

            <span className="w-full truncate whitespace-nowrap text-[10px] font-bold leading-none tracking-tight text-ink sm:text-sm md:text-base">
              {isAr ? "كشف" : "Statement"}
            </span>
          </Link>

          <Link
            href="/portal/requests/new"
            className="group flex min-h-[105px] min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface-raised px-1 py-3 text-center shadow-lg transition duration-300 hover:-translate-y-1 hover:border-brand-500/30 sm:min-h-[145px] sm:gap-3 sm:p-3"
          >
            <Send className="h-6 w-6 shrink-0 text-brand-500 transition group-hover:scale-110 sm:h-8 sm:w-8" />

            <span className="w-full truncate whitespace-nowrap text-[10px] font-bold leading-none tracking-tight text-ink sm:text-sm md:text-base">
              {isAr ? "تحويل" : "Transfer"}
            </span>
          </Link>
        </section>
      )}

      {/* RECENT ACTIVITY */}
      {widgets.requests && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-2 rounded-[22px] border border-slate-200 bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)] dark:border-slate-700 dark:bg-[#0f1b2d]">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e6f4ed] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                <Bell className="h-5 w-5" />
                <span className="absolute bottom-2 right-2 h-2 w-2 rounded-full bg-emerald-600" />
              </div>

              <h2 className="truncate text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                {isAr ? "أحدث النشاطات" : "Recent activity"}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/portal/requests"
                className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-bold text-emerald-700 transition hover:text-emerald-600 dark:text-emerald-400"
              >
                {isAr ? "عرض الكل" : "View all"}
                <span aria-hidden>{isAr ? "←" : "→"}</span>
              </Link>
            </div>
          </div>

          {requests.length === 0 ? (
            <div className="rounded-[22px] border border-slate-200 bg-white p-7 text-center shadow-sm dark:border-slate-700 dark:bg-[#0f1b2d]">
              <Clock className="mx-auto mb-3 h-7 w-7 text-ink-tertiary" />

              <p className="text-xs text-ink-secondary">
                {isAr
                  ? "لا توجد نشاطات حديثة (إيداع/سحب) بعد."
                  : "No recent deposit or withdrawal activity yet."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {requests.slice(0, 3).map((r: any) => (
                <ActivityItem
                  key={r.id}
                  r={r}
                  isAr={isAr}
                  money={money}
                  variant="activity"
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECONDARY WIDGETS */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {nextPayout && (
          <div className="rounded-2xl border border-line bg-surface p-4 text-center shadow-lg">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10">
              <Coins className="h-5 w-5 text-brand-400" />
            </div>

            <p className="text-[11px] font-medium text-ink-secondary">
              {isAr ? "التوزيع القادم" : "Next distribution"}
            </p>

            <p dir="ltr" className="mt-2 text-base font-extrabold text-ink">
              {money(nextPayout.amount)}
            </p>

            <p className="mt-1 text-[10px] text-ink-tertiary">
              {new Date(nextPayout.date).toLocaleDateString(locale)}
            </p>
          </div>
        )}

        {allocation.length > 0 && (
          <div className="rounded-2xl border border-line bg-surface p-4 text-center shadow-lg">
            <div
              className="relative mx-auto mb-2 h-12 w-12 rounded-full"
              style={{
                background: `conic-gradient(${allocation[0].color} ${allocation[0].value}%, ${
                  allocation[1]?.color || "rgb(var(--border))"
                } ${allocation[1]?.value || 0}%)`,
              }}
            >
              <div className="absolute inset-1.5 rounded-full bg-surface" />
            </div>

            <p className="mb-2 text-[11px] font-medium text-ink-secondary">
              {isAr ? "توزيع الأصول" : "Asset allocation"}
            </p>

            <div className="flex flex-col items-center gap-1">
              {allocation.slice(0, 2).map((item: any, index: number) => (
                <div
                  key={`${item.name}-${index}`}
                  className="flex items-center gap-1"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="text-[9px] font-medium text-ink-secondary">
                    {item.name} ({item.value}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INVESTMENT PERFORMANCE METRICS */}
      {widgets.metrics && (
        <section className="pt-2">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-ink">
            <Award className="h-5 w-5 text-brand-400" />

            {isAr
              ? "مقاييس الأداء الاستثماري"
              : "Investment performance metrics"}
          </h2>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: "IRR",
                value:
                  typeof stats.irr === "number"
                    ? `${stats.irr >= 0 ? "+" : ""}${stats.irr.toFixed(2)}%`
                    : isAr
                      ? "غير متاح"
                      : "Not available",
                icon: Percent,
                color: "text-brand-400",
                bg: "bg-brand-500/10",
              },
              {
                label: "MOIC",
                value: `${Number(stats.moic || 0).toFixed(2)}x`,
                icon: TrendingUp,
                color: "text-info",
                bg: "bg-info/10",
              },
              {
                label: "DPI",
                value: `${Number(stats.dpi || 0).toFixed(2)}x`,
                icon: Wallet,
                color: "text-brand-500",
                bg: "bg-brand-500/10",
              },
              {
                label: "TVPI",
                value: `${Number(stats.tvpi || 0).toFixed(2)}x`,
                icon: Target,
                color: "text-warning",
                bg: "bg-warning/10",
              },
            ].map((metric) => {
              const Icon = metric.icon;

              return (
                <div
                  key={metric.label}
                  className="rounded-2xl border border-line bg-surface p-4 transition hover:border-brand-500/30 hover:bg-surface-raised"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold text-ink-secondary">
                      {metric.label}
                    </p>

                    <div className={cn("rounded-lg p-2", metric.bg)}>
                      <Icon className={cn("h-4 w-4", metric.color)} />
                    </div>
                  </div>

                  <p
                    dir="ltr"
                    className={cn(
                      "text-xl font-black tracking-tight text-ink",
                      isAr ? "text-right" : "text-left"
                    )}
                  >
                    {metric.value}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* NAV TIMELINE CHART */}
      {widgets.chart && timeline.length > 0 && (
        <section className="rounded-[24px] border border-line bg-surface p-5 shadow-lg sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-ink sm:text-base">
                {isAr
                  ? "تطور قيمة المحفظة (NAV)"
                  : "Portfolio value (NAV) over time"}
              </h2>

              <p className="mt-1 text-xs text-ink-secondary">
                {isAr
                  ? `آخر ${timeline.length} أشهر`
                  : `Last ${timeline.length} months`}
              </p>
            </div>
          </div>

          <NavChart data={timeline} />
        </section>
      )}

      {/* DEAL LEVEL BREAKDOWN */}
      {widgets.deals && deals.length > 0 && (
        <section className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                {isAr ? "تفاصيل الاستثمارات" : "Investment details"}
              </h2>

              <p className="mt-1 text-xs text-ink-secondary">
                {isAr
                  ? "أداء كل صفقة على حدة"
                  : "Individual deal performance"}
              </p>
            </div>

            <LayoutGrid className="h-5 w-5 text-brand-400" />
          </div>

          <div className="divide-y divide-line">
            {deals.map((deal: any) => (
              <div key={deal.id}>
                <button
                  onClick={() =>
                    setExpandedDeal(
                      expandedDeal === deal.id ? null : deal.id
                    )
                  }
                  className="flex w-full items-center justify-between gap-3 p-4 text-start transition hover:bg-surface-muted/30 sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info/10 text-info">
                      <TrendingUp className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {deal.name}
                      </p>

                      <p className="mt-1 text-[11px] text-ink-secondary">
                        {isAr ? "بدأ في" : "Started on"} {deal.investedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                    <div className="text-end">
                      <p dir="ltr" className="text-sm font-extrabold text-ink">
                        {money(deal.currentValue)}
                      </p>

                      <p
                        dir="ltr"
                        className={cn(
                          "mt-1 text-[11px] font-bold",
                          deal.roi >= 0 ? "text-success" : "text-danger"
                        )}
                      >
                        {deal.roi >= 0 ? "+" : ""}
                        {deal.roi.toFixed(1)}% ROI
                      </p>
                    </div>

                    <div className="rounded-full bg-surface-muted p-1.5">
                      {expandedDeal === deal.id ? (
                        <ChevronUp className="h-4 w-4 text-ink-secondary" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-ink-secondary" />
                      )}
                    </div>
                  </div>
                </button>

                {expandedDeal === deal.id && (
                  <div className="bg-surface-muted px-4 pb-5 sm:px-5">
                    <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
                      <div className="rounded-xl border border-line bg-surface-raised p-3">
                        <p className="mb-2 text-[10px] text-ink-secondary">
                          {isAr ? "رأس المال" : "Capital"}
                        </p>

                        <p className="text-sm font-bold text-ink">
                          {money(deal.capital)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-line bg-surface-raised p-3">
                        <p className="mb-2 text-[10px] text-ink-secondary">
                          {isAr ? "الأرباح" : "Profits"}
                        </p>

                        <p className="text-sm font-bold text-success">
                          {money(deal.totalProfit)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-line bg-surface-raised p-3">
                        <p className="mb-2 text-[10px] text-ink-secondary">
                          {isAr ? "المسحوب" : "Withdrawn"}
                        </p>

                        <p className="text-sm font-bold text-ink">
                          {money(deal.withdrawn)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-line bg-surface-raised p-3">
                        <p className="mb-2 text-[10px] text-ink-secondary">
                          MOIC
                        </p>

                        <p className="text-sm font-bold text-info">
                          {Number(deal.moic || 0).toFixed(2)}x
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* RECENT REQUESTS */}
      {widgets.requests && requests.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-2 rounded-[22px] border border-slate-200 bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)] dark:border-slate-700 dark:bg-[#0f1b2d]">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e6f4ed] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                <Clock className="h-5 w-5" />
              </div>

              <h2 className="truncate text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                {isAr ? "آخر الطلبات" : "Recent requests"}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/portal/requests"
                className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-bold text-emerald-700 transition hover:text-emerald-600 dark:text-emerald-400"
              >
                {isAr ? "عرض الكل" : "View all"}
                <span aria-hidden>{isAr ? "←" : "→"}</span>
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            {requests.slice(0, 3).map((r: any) => (
              <ActivityItem
                key={r.id}
                r={r}
                isAr={isAr}
                money={money}
                variant="requests"
              />
            ))}
          </div>
        </section>
      )}

      {/* SUPPORT */}
      <footer className="flex flex-col items-center gap-4 pb-8 pt-4 text-center">
        <Link
          href="/portal/messages"
          className="flex items-center gap-2 rounded-xl border border-line bg-surface-raised px-5 py-3 text-sm font-bold text-ink-secondary transition hover:border-brand-500/40 hover:text-brand-400"
        >
          <MessageSquare className="h-4 w-4" />
          {isAr ? "تواصل مع الدعم الفني" : "Contact technical support"}
        </Link>

        <p className="max-w-md text-[10px] leading-relaxed text-ink-tertiary">
          {isAr
            ? "إخلاء مسؤولية: المنصة أداة إدارية لعلاقات المستثمرين ولا تقدم توصيات استثمارية. الاستثمارات تنطوي على مخاطر، يرجى مراجعة مستشارك المالي."
            : "Disclaimer: This platform is an investor relationship management tool and does not provide investment recommendations. Investments involve risk; please consult your financial advisor."}
        </p>
      </footer>
    </div>
  );
}

/* NAV CHART */
function NavChart({
  data,
}: {
  data: { month: string; nav: number }[];
}) {
  if (data.length === 0) return null;

  const chartData = data.length === 1 ? [data[0], data[0]] : data;

  const max = Math.max(...chartData.map((d) => d.nav), 1);
  const min = Math.min(...chartData.map((d) => d.nav));
  const range = max - min || 1;

  const w = 500;
  const h = 140;
  const pad = 15;

  const points = chartData.map((d, i) => {
    const x =
      pad + (i * (w - pad * 2)) / Math.max(1, chartData.length - 1);

    const y = h - pad - ((d.nav - min) / range) * (h - pad * 2);

    return { x, y, ...d };
  });

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const areaPath = `${path} L ${points[points.length - 1].x} ${
    h - pad
  } L ${points[0].x} ${h - pad} Z`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-32 w-full overflow-visible text-brand-500"
      >
        <defs>
          <linearGradient
            id="navGradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="currentColor"
              stopOpacity="0.3"
            />

            <stop
              offset="100%"
              stopColor="currentColor"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#navGradient)" />

        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="3"
            fill="currentColor"
          />
        ))}
      </svg>

      <div className="mt-2 flex justify-between gap-2 overflow-x-auto px-2">
        {chartData.map((d, i) => (
          <span
            key={`${d.month}-${i}`}
            className="whitespace-nowrap text-[10px] font-medium text-ink-tertiary"
          >
            {d.month.slice(5)}
          </span>
        ))}
      </div>
    </div>
  );
}