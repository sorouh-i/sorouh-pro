"use client";

import { VerifiedBadge } from "@/components/ui/verified-badge";
import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import {
  Wallet, TrendingUp, Clock, FileText, Activity,
  ChevronDown, ChevronUp, Award, Settings, Eye, EyeOff, X, Loader2,
  ArrowDownToLine, ArrowUpFromLine, Send, Percent, Target, LayoutGrid,
  Coins, MessageSquare, ChevronLeft,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { cn } from "@/lib/utils";
import { useCurrency } from "@/lib/currency-context";
import { InstallAppButton } from "@/components/ui/install-app-button";

type WidgetKey = "metrics" | "account" | "chart" | "deals" | "actions" | "requests";

const DEFAULT_WIDGETS: Record<WidgetKey, boolean> = {
  metrics: true,
  account: true,
  chart: true,
  deals: true,
  actions: true,
  requests: true,
};

export default function PortalDashboard() {
  const { data: metricsData, loading, lastSync } = useLiveData<any>(
    "/api/portal/metrics",
    15000
  );
  const [expandedDeal, setExpandedDeal] = useState<string | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [widgets, setWidgets] = useState<Record<WidgetKey, boolean>>(
    DEFAULT_WIDGETS
  );
  const [showBalance, setShowBalance] = useState(true);
  const { format: formatCurrency } = useCurrency();

  const money = (value: number) => {
    const formatted = formatCurrency(Number(value) || 0);
    if (formatted === "—") return formatted;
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

  if (loading || !metricsData) {
    return (
      <div className="flex h-64 items-center justify-center bg-surface">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (metricsData.error === "suspended") {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-200">
        <p className="font-semibold text-red-200">حسابك معلّق</p>
        <p className="mt-2 text-sm text-red-300/80">{metricsData.reason}</p>
      </div>
    );
  }

  const firstName = metricsData.investor?.name?.split(" ")[0] || "بك";
  const isAccountVerified = metricsData.investor?.accountVerified === true;
  const allocation = metricsData?.allocation || [];
  const nextPayout = metricsData?.nextPayout || null;
  const deals = metricsData.deals || [];
  const timeline = metricsData.timeline || [];
  const requests = metricsData.requests || [];
  const pendingCount = requests.filter((r: any) => r.status === "pending").length;
  const pendingAmount = requests
    .filter((r: any) => r.status === "pending")
    .reduce((sum: number, r: any) => sum + Math.max(0, Number(r.amount) || 0), 0);
  const available = Math.max(
    0,
    Number(stats?.availableBalance ?? stats?.nav ?? 0)
  );

  return (
    <div dir="rtl" className="sorouh-investor-dashboard min-h-screen bg-surface pb-24 text-ink">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.10),transparent_35%)]" />

      <div className="relative mx-auto max-w-5xl space-y-5 px-4 pt-4">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xl font-extrabold text-ink sm:text-2xl">
              مرحباً {firstName} 👋
              {isAccountVerified && <VerifiedBadge />}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              نظرة شاملة على أداء محفظتك.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-xs font-bold text-emerald-300">نشط</span>
            </div>

            <button
              onClick={() => setCustomizerOpen(!customizerOpen)}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10"
            >
              <Settings className="h-3.5 w-3.5" /> تخصيص
            </button>

            <InstallAppButton variant="compact" />
          </div>
        </div>

        {/* Customizer */}
        {customizerOpen && (
          <div className="rounded-2xl border border-blue-400/20 bg-blue-500/[0.06] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">تخصيص اللوحة</h3>
              <div className="flex items-center gap-1">
                <button
                  onClick={resetWidgets}
                  className="rounded px-2 py-1 text-[10px] font-medium text-slate-400 transition hover:bg-white/5"
                >
                  استعادة الافتراضي
                </button>
                <button
                  onClick={() => setCustomizerOpen(false)}
                  className="rounded p-1 transition hover:bg-white/5"
                >
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: "metrics" as WidgetKey, label: "مقاييس الأداء" },
                { key: "account" as WidgetKey, label: "بطاقة الأصول" },
                { key: "chart" as WidgetKey, label: "الرسم البياني" },
                { key: "deals" as WidgetKey, label: "تفاصيل الاستثمارات" },
                { key: "actions" as WidgetKey, label: "إجراءات سريعة" },
                { key: "requests" as WidgetKey, label: "آخر الطلبات" },
              ].map((w) => (
                <button
                  key={w.key}
                  onClick={() => toggleWidget(w.key)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition",
                    widgets[w.key]
                      ? "border-emerald-400/20 bg-emerald-500/10 text-white"
                      : "border-transparent bg-transparent text-slate-500 hover:bg-white/5"
                  )}
                >
                  {w.label}
                  {widgets[w.key] ? (
                    <Eye className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Hero card */}
        {widgets.account && (
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#064e3b] via-[#0f172a] to-[#0f172a] sorouh-dashboard-hero p-5 shadow-2xl sm:p-6">
            <div className="pointer-events-none absolute -right-32 -top-32 h-64 w-64 rounded-full bg-emerald-500/15 blur-[50px]" />
            <div className="pointer-events-none absolute -bottom-32 -left-32 h-64 w-64 rounded-full bg-blue-500/10 blur-[50px]" />

            <div className="relative z-10">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-400">
                    إجمالي الأصول (NAV)
                  </span>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="text-slate-500 transition hover:text-slate-300"
                  >
                    {showBalance ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="mb-3 flex items-baseline gap-2" dir="ltr">
                <span className="whitespace-nowrap text-[clamp(2.5rem,9vw,4.25rem)] font-extrabold tabular-nums tracking-tight text-white drop-shadow-sm">
                  {showBalance ? money(stats.nav) : "••••••"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-slate-400">
                    رأس المال المستثمر
                  </span>
                  <span
                    className="text-lg font-black leading-tight tabular-nums tracking-tight text-white sm:text-2xl"
                    dir="ltr"
                  >
                    {showBalance ? money(stats.capital) : "••••"}
                  </span>
                </div>
                <div className="flex flex-col gap-1 border-r border-white/10 pr-3">
                  <span className="text-[11px] font-medium text-slate-400">
                    العائد المسجل
                  </span>
                  <span
                    className={cn(
                      "text-lg font-black leading-tight tabular-nums tracking-tight sm:text-2xl",
                      stats.roi >= 0 ? "text-emerald-400" : "text-rose-400"
                    )}
                    dir="ltr"
                  >
                    {showBalance
                      ? `${stats.roi >= 0 ? "+" : ""}${stats.roi.toFixed(1)}%`
                      : "•••"}
                  </span>
                </div>
                <div className="flex flex-col gap-1 border-r border-white/10 pr-3">
                  <span className="text-[11px] font-medium text-slate-400">
                    قيد المراجعة
                  </span>
                  <span
                    className="text-lg font-black leading-tight tabular-nums tracking-tight text-amber-400 sm:text-2xl"
                    dir="ltr"
                  >
                    {showBalance ? money(pendingAmount) : "••••"}
                  </span>
                </div>
                <div className="flex flex-col gap-1 border-r border-white/10 pr-3">
                  <span className="text-[11px] font-medium text-slate-400">
                    المتاح للسحب
                  </span>
                  <span
                    className="text-lg font-black leading-tight tabular-nums tracking-tight text-white sm:text-2xl"
                    dir="ltr"
                  >
                    {showBalance ? money(available) : "••••"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Payout + Allocation */}
        <div className="grid grid-cols-2 gap-2 sm:gap-4">
          {nextPayout && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-4 text-center">
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/15">
                <Coins className="h-5 w-5 text-emerald-400" />
              </div>
              <p className="mb-1 text-[11px] font-medium text-slate-400">
                التوزيع القادم
              </p>
              <p className="text-base font-bold text-white" dir="ltr">
                {money(nextPayout.amount)}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                {new Date(nextPayout.date).toLocaleDateString("ar-SA")}
              </p>
            </div>
          )}

          {allocation.length > 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-4 text-center">
              <div
                className="relative mb-2 h-12 w-12 shrink-0 rounded-full"
                style={{
                  background: `conic-gradient(${allocation[0].color} ${allocation[0].value}%, ${allocation[1].color} ${allocation[1].value}%)`,
                }}
              >
                <div className="absolute inset-1.5 rounded-full bg-surface-panel sorouh-dashboard-card" />
              </div>
              <p className="mb-1 text-[11px] font-medium text-slate-400">
                توزيع الأصول
              </p>
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1">
                  <div
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: allocation[0].color }}
                  />
                  <span className="text-[9px] font-medium text-slate-400">
                    {allocation[0].name} ({allocation[0].value}%)
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <div
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: allocation[1].color }}
                  />
                  <span className="text-[9px] font-medium text-slate-400">
                    {allocation[1].name} ({allocation[1].value}%)
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        {widgets.actions && (
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            <Link
              href="/portal/deposit"
              className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 p-3 shadow-[0_4px_20px_-4px_rgba(16,185,129,0.5)] transition-all duration-300 hover:-translate-y-1 sm:p-4"
            >
              <ArrowDownToLine className="h-5 w-5 text-white transition-transform group-hover:scale-110 sm:h-6 sm:w-6" />
              <span className="text-[11px] font-bold text-white sm:text-xs">
                إيداع
              </span>
            </Link>
            <Link
              href="/portal/withdraw"
              className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-3 transition-all duration-300 hover:-translate-y-1 hover:border-rose-400/30 sm:p-4"
            >
              <ArrowUpFromLine className="h-5 w-5 text-rose-400 transition-transform group-hover:scale-110 sm:h-6 sm:w-6" />
              <span className="text-[11px] font-bold text-slate-200 sm:text-xs">
                سحب
              </span>
            </Link>
            <Link
              href="/portal/portfolio/print"
              target="_blank"
              className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-3 transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/30 sm:p-4"
            >
              <FileText className="h-5 w-5 text-blue-400 transition-transform group-hover:scale-110 sm:h-6 sm:w-6" />
              <span className="text-[11px] font-bold text-slate-200 sm:text-xs">
                كشف
              </span>
            </Link>
            <Link
              href="/portal/requests/new"
              className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-3 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-400/30 sm:p-4"
            >
              <Send className="h-5 w-5 text-indigo-400 transition-transform group-hover:scale-110 sm:h-6 sm:w-6" />
              <span className="text-[11px] font-bold text-slate-200 sm:text-xs">
                تحويل
              </span>
            </Link>
          </div>
        )}

        {/* Recent Activity */}
        {widgets.requests && (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card">
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-3">
              <h2 className="text-sm font-bold text-white">آخر النشاطات</h2>
              <Link
                href="/portal/requests"
                className="text-[11px] font-medium text-emerald-400 hover:underline"
              >
                عرض الكل
              </Link>
            </div>
            <div className="divide-y divide-white/5">
              {requests.length === 0 ? (
                <div className="p-6 text-center">
                  <Clock className="mx-auto mb-2 h-6 w-6 text-slate-600" />
                  <p className="text-xs text-slate-500">
                    لا توجد نشاطات حديثة (إيداع/سحب) بعد.
                  </p>
                </div>
              ) : (
                requests.slice(0, 3).map((r: any) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "rounded-full p-1.5",
                          r.type === "deposit"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        )}
                      >
                        {r.type === "deposit" ? (
                          <ArrowDownToLine className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpFromLine className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">
                          {r.type === "deposit"
                            ? "إيداع"
                            : r.type === "withdraw"
                            ? "سحب"
                            : r.type}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {new Date(r.createdAt).toLocaleDateString("ar-SA")}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs font-bold tabular-nums text-white">
                      {r.amount ? money(r.amount) : "—"}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Metrics */}
        {widgets.metrics && (
          <div className="pt-2">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
              <Award className="h-4 w-4 text-emerald-400" /> مقاييس الأداء
              الاستثماري
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-4 transition-all hover:border-emerald-400/20">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-400">IRR</p>
                  <div className="rounded-md bg-emerald-500/15 p-1.5">
                    <Percent className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                </div>
                <p
                  className="text-xl font-black tabular-nums tracking-tight text-white"
                  dir="ltr"
                >
                  {typeof stats.irr === "number"
                    ? `${stats.irr >= 0 ? "+" : ""}${stats.irr.toFixed(2)}%`
                    : "غير متاح"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-4 transition-all hover:border-blue-400/20">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-400">MOIC</p>
                  <div className="rounded-md bg-blue-500/15 p-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-blue-400" />
                  </div>
                </div>
                <p
                  className="text-xl font-black tabular-nums tracking-tight text-white"
                  dir="ltr"
                >
                  {stats.moic.toFixed(2)}x
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-4 transition-all hover:border-indigo-400/20">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-400">DPI</p>
                  <div className="rounded-md bg-indigo-500/15 p-1.5">
                    <Wallet className="h-3.5 w-3.5 text-indigo-400" />
                  </div>
                </div>
                <p
                  className="text-xl font-black tabular-nums tracking-tight text-white"
                  dir="ltr"
                >
                  {stats.dpi.toFixed(2)}x
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-4 transition-all hover:border-amber-400/20">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-400">TVPI</p>
                  <div className="rounded-md bg-amber-500/15 p-1.5">
                    <Target className="h-3.5 w-3.5 text-amber-400" />
                  </div>
                </div>
                <p
                  className="text-xl font-black tabular-nums tracking-tight text-white"
                  dir="ltr"
                >
                  {stats.tvpi.toFixed(2)}x
                </p>
              </div>
            </div>
          </div>
        )}

        {/* NAV chart */}
        {widgets.chart && timeline.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">
                  تطور قيمة المحفظة (NAV)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  آخر {timeline.length} أشهر
                </p>
              </div>
              <div className="rounded-lg bg-emerald-500/15 p-2">
                <Activity className="h-5 w-5 text-emerald-400" />
              </div>
            </div>
            <NavChart data={timeline} />
          </div>
        )}

        {/* Deals breakdown */}
        {widgets.deals && deals.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card">
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-white">
                  تفاصيل الاستثمارات
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  أداء كل صفقة على حدة
                </p>
              </div>
              <LayoutGrid className="h-4 w-4 text-slate-500" />
            </div>
            <div className="divide-y divide-white/5">
              {deals.map((deal: any) => (
                <div key={deal.id}>
                  <button
                    onClick={() =>
                      setExpandedDeal(
                        expandedDeal === deal.id ? null : deal.id
                      )
                    }
                    className="flex w-full items-center justify-between p-5 text-right transition-colors hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                        <TrendingUp className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">
                          {deal.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          بدأ في {deal.investedAt}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-left">
                        <p className="text-sm font-black tabular-nums text-white">
                          {money(deal.currentValue)}
                        </p>
                        <p
                          className={`mt-0.5 text-[11px] font-bold ${
                            deal.roi >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {deal.roi >= 0 ? "+" : ""}
                          {deal.roi.toFixed(1)}% ROI
                        </p>
                      </div>
                      <div className="rounded-full bg-white/5 p-1.5">
                        {expandedDeal === deal.id ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                    </div>
                  </button>
                  {expandedDeal === deal.id && (
                    <div className="bg-white/[0.02] px-5 pb-5">
                      <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                          <p className="mb-1 text-[10px] font-medium text-slate-500">
                            رأس المال
                          </p>
                          <p className="text-sm font-bold tabular-nums text-white">
                            {money(deal.capital)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                          <p className="mb-1 text-[10px] font-medium text-slate-500">
                            الأرباح
                          </p>
                          <p className="text-sm font-bold tabular-nums text-emerald-400">
                            {money(deal.totalProfit)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                          <p className="mb-1 text-[10px] font-medium text-slate-500">
                            المسحوب
                          </p>
                          <p className="text-sm font-bold tabular-nums text-white">
                            {money(deal.withdrawn)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                          <p className="mb-1 text-[10px] font-medium text-slate-500">
                            MOIC
                          </p>
                          <p className="text-sm font-bold tabular-nums text-blue-400">
                            {deal.moic.toFixed(2)}x
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Requests */}
        {widgets.requests && requests.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-surface-panel sorouh-dashboard-card">
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
              <h2 className="text-sm font-bold text-white">آخر الطلبات</h2>
              <Link
                href="/portal/requests"
                className="flex items-center gap-1 text-xs font-medium text-emerald-400 transition-colors hover:text-emerald-300"
              >
                عرض الكل <ChevronLeft className="h-3.5 w-3.5 rotate-180" />
              </Link>
            </div>
            <div className="divide-y divide-white/5">
              {requests.slice(0, 3).map((r: any) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-white/5 p-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {r.type === "withdraw"
                          ? "طلب سحب"
                          : r.type === "deposit"
                          ? "طلب إيداع"
                          : r.type}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {new Date(r.createdAt).toLocaleDateString("ar-SA")}
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-black tabular-nums text-white">
                      {r.amount ? money(r.amount) : "—"}
                    </p>
                    <span
                      className={`text-[10px] font-bold ${
                        r.status === "pending"
                          ? "text-amber-400"
                          : r.status === "executed"
                          ? "text-emerald-400"
                          : r.status === "rejected"
                          ? "text-rose-400"
                          : "text-blue-400"
                      }`}
                    >
                      {r.status === "pending"
                        ? "معلق"
                        : r.status === "executed"
                        ? "منفذ"
                        : r.status === "rejected"
                        ? "مرفوض"
                        : "معتمد"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 flex flex-col items-center gap-4 pb-8 text-center">
          <Link
            href="/portal/messages"
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/10"
          >
            <MessageSquare className="h-4 w-4" />
            تواصل مع الدعم الفني
          </Link>
          <p className="max-w-md text-[10px] leading-relaxed text-slate-500">
            إخلاء مسؤولية: المنصة أداة إدارية لعلاقات المستثمرين ولا تقدم توصيات
            استثمارية. الاستثمارات تنطوي على مخاطر، يرجى مراجعة مستشارك المالي.
          </p>
        </div>
      </div>
    </div>
  );
}

function NavChart({ data }: { data: { month: string; nav: number }[] }) {
  if (data.length === 0) return null;
  const chartData = data.length === 1 ? [data[0], data[0]] : data;
  const max = Math.max(...chartData.map((d) => d.nav), 1);
  const min = Math.min(...chartData.map((d) => d.nav));
  const range = max - min || 1;
  const w = 500,
    h = 140,
    pad = 15;

  const points = chartData.map((d, i) => {
    const x = pad + (i * (w - pad * 2)) / Math.max(1, chartData.length - 1);
    const y = h - pad - ((d.nav - min) / range) * (h - pad * 2);
    return { x, y, ...d };
  });

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
  const areaPath = `${path} L ${points[points.length - 1].x} ${h - pad} L ${
    points[0].x
  } ${h - pad} Z`;

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full">
        <defs>
          <linearGradient id="navGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#navGradient)" />
        <path
          d={path}
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill="#10b981" />
        ))}
      </svg>
      <div className="mt-2 flex justify-between overflow-x-auto px-2">
        {chartData.map((d, i) => (
          <span
            key={`${d.month}-${i}`}
            className="whitespace-nowrap text-[10px] font-medium text-slate-500"
          >
            {d.month.slice(5)}
          </span>
        ))}
      </div>
    </div>
  );
}