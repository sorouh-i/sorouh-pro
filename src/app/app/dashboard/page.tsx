"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Users, Briefcase, TrendingUp, Clock, ArrowLeft, ArrowRight, ShieldCheck, Zap, ChevronLeft, ChevronRight } from "lucide-react";
import { formatSAR, formatRelative, requestTypeLabel } from "@/lib/demo-data";
import { useLiveData } from "@/lib/use-live-data";
import { StatCard } from "@/components/ui/stat-card";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { SkeletonCard } from "@/components/ui/skeleton";

const dict = {
  ar: {
    dashboard: "لوحة التحكم",
    subtitle: "نظرة عامة على محفظتك.",
    protectedData: "بيانات محمية",
    liveSync: "مزامنة فورية",
    investorUnit: "مستثمر",
    investors: "المستثمرون",
    managedFunds: "الأموال المُدارة",
    totalProfits: "إجمالي الأرباح",
    pendingRequests: "طلبات معلقة",
    total: "إجمالي",
    needsDecision: "تحتاج قرارك",
    allControlled: "كل شيء تحت السيطرة",
    newSignupReq: "طلب انضمام جديد",
    awaitingApproval: "بانتظار موافقتك",
    latestPending: "آخر الطلبات المعلقة",
    viewAll: "عرض الكل",
    review: "مراجعة",
    noPending: "لا توجد طلبات معلقة. كل شيء تحت السيطرة ✓",
    profitTrend: "تطور الأرباح",
    lastMonths: "آخر {n} أشهر",
  },
  en: {
    dashboard: "Dashboard",
    subtitle: "Overview of your portfolio.",
    protectedData: "Protected data",
    liveSync: "Live sync",
    investorUnit: "investor",
    investors: "Investors",
    managedFunds: "Managed funds",
    totalProfits: "Total profits",
    pendingRequests: "Pending requests",
    total: "Total",
    needsDecision: "Needs your decision",
    allControlled: "All under control",
    newSignupReq: "new signup request",
    awaitingApproval: "Awaiting your approval",
    latestPending: "Latest pending requests",
    viewAll: "View all",
    review: "Review",
    noPending: "No pending requests. All under control ✓",
    profitTrend: "Profit trend",
    lastMonths: "Last {n} months",
  },
} as const;

function useLocaleInfo() {
  const pathname = usePathname();
  const seg = pathname?.split("/")[1];
  const locale: "ar" | "en" = seg === "en" ? "en" : "ar";
  const isRTL = locale === "ar";
  useEffect(() => {
    const prevLang = document.documentElement.lang;
    const prevDir = document.documentElement.dir;
    document.documentElement.lang = locale;
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    return () => {
      document.documentElement.lang = prevLang;
      document.documentElement.dir = prevDir;
    };
  }, [locale, isRTL]);
  return { locale, isRTL, t: dict[locale] };
}

export default function AppDashboardPage() {
  const { locale, isRTL, t } = useLocaleInfo();
  const { data: invData, loading: invLoading } = useLiveData<{ investors: any[]; pendingSignups: any[] }>("/api/investors", 30000);
  const { data: reqData, loading: reqLoading, lastSync } = useLiveData<{ requests: any[] }>("/api/requests", 30000);
  const { data: profitData } = useLiveData<{ profits: any[] }>("/api/profits", 60000);

  if (invLoading || reqLoading) {
    return (
      <div className="space-y-6" dir={isRTL ? "rtl" : "ltr"}>
        <div className="skeleton h-8 w-64 rounded-lg" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const investors = invData?.investors || [];
  const pendingSignups = invData?.pendingSignups || [];
  const requests = reqData?.requests || [];
  const profits = profitData?.profits || [];

  const totalFunds = investors.reduce((s: number, i: any) => s + (i.balance || 0), 0);
  const totalProfits = profits.reduce((s: number, p: any) => s + (p.amount || 0), 0);
  const pendingReqs = requests.filter((r: any) => r.status === "pending");

  const profitByMonth: Record<string, number> = {};
  profits.forEach((p: any) => {
    const month = (p.date || "").slice(0, 7);
    if (month) profitByMonth[month] = (profitByMonth[month] || 0) + (p.amount || 0);
  });
  const chartData = Object.entries(profitByMonth).sort().slice(-6);

  const investorCountLabel =
    locale === "en"
      ? investors.length === 1 ? t.investorUnit : `${t.investorUnit}s`
      : t.investorUnit;

  return (
    <div className="min-w-0 space-y-6" dir={isRTL ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{t.dashboard}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="shrink-0">
          <LiveSyncIndicator lastSync={lastSync} />
        </div>
      </div>

      {/* Trust strip */}
      <div className="flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-l from-emerald-50 to-white p-3 text-xs shadow-sm ltr:bg-gradient-to-r sm:p-4">
        <div className="flex shrink-0 items-center gap-2 text-emerald-700">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="font-medium whitespace-nowrap">{t.protectedData}</span>
        </div>
        <span className="h-4 w-px bg-emerald-200 shrink-0" />
        <div className="flex shrink-0 items-center gap-2 text-emerald-700">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100">
            <Zap className="h-4 w-4" />
          </span>
          <span className="font-medium whitespace-nowrap">{t.liveSync}</span>
        </div>
        <span className="h-4 w-px bg-emerald-200 shrink-0" />
        <div className="flex min-w-0 items-center gap-2 text-emerald-700">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100">
            <Users className="h-4 w-4" />
          </span>
          <span className="truncate font-medium">
            {investors.length} {investorCountLabel}
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
        <StatCard
          label={t.investors}
          value={investors.length.toString()}
          icon={Users}
          href="/app/investors"
          color="blue"
          trend="up"
          trendLabel={t.total}
        />
        <StatCard
          label={t.managedFunds}
          value={formatSAR(totalFunds)}
          icon={Briefcase}
          href="/app/transactions"
          color="emerald"
        />
        <StatCard
          label={t.totalProfits}
          value={formatSAR(totalProfits)}
          icon={TrendingUp}
          href="/app/profits"
          color="indigo"
        />
        <StatCard
          label={t.pendingRequests}
          value={pendingReqs.length.toString()}
          icon={Clock}
          href="/app/approvals"
          color={pendingReqs.length > 0 ? "amber" : "blue"}
          trendLabel={pendingReqs.length > 0 ? t.needsDecision : t.allControlled}
        />
      </div>

      {/* Pending Signups Alert */}
      {pendingSignups.length > 0 && (
        <Link
          href="/app/investors"
          className="flex w-full items-center justify-between gap-3 overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-l from-amber-50 to-white p-4 shadow-sm transition hover:shadow-md ltr:bg-gradient-to-r"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0 rounded-full bg-amber-100 p-2 motion-safe:animate-pulse">
              <Users className="h-4 w-4 text-amber-700" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-amber-900">
                {pendingSignups.length} {t.newSignupReq}
              </p>
              <p className="truncate text-xs text-amber-700">{t.awaitingApproval}</p>
            </div>
          </div>
          {isRTL
            ? <ChevronLeft className="h-5 w-5 shrink-0 text-amber-600" />
            : <ChevronRight className="h-5 w-5 shrink-0 text-amber-600" />}
        </Link>
      )}

      {/* Pending Requests */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4">
          <h2 className="min-w-0 truncate text-base font-semibold text-slate-900 sm:text-lg">{t.latestPending}</h2>
          <Link href="/app/approvals" className="flex shrink-0 items-center gap-1 py-2 text-xs font-medium text-blue-600 hover:underline sm:text-sm">
            {t.viewAll} {isRTL ? <ArrowLeft className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {pendingReqs.slice(0, 5).map((r: any) => (
            <div key={r.id} className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                  {r.investorName?.[0] || "?"}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{r.investorName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {requestTypeLabel[r.type as keyof typeof requestTypeLabel]} · {formatRelative(r.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                {r.amount && (
                  <p className="text-sm font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                    {formatSAR(r.amount)}
                  </p>
                )}
                <Link
                  href={`/app/approvals/${r.id}`}
                  className="shrink-0 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-600 transition hover:bg-blue-100 min-h-[32px] flex items-center"
                >
                  {t.review}
                </Link>
              </div>
            </div>
          ))}
          {pendingReqs.length === 0 && (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-slate-500">{t.noPending}</p>
            </div>
          )}
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-slate-900 sm:text-lg">{t.profitTrend}</h2>
              <p className="text-xs text-slate-500">{t.lastMonths.replace("{n}", String(chartData.length))}</p>
            </div>
            <TrendingUp className="h-5 w-5 shrink-0 text-emerald-500" />
          </div>
          <MiniChart data={chartData} />
        </div>
      )}
    </div>
  );
}

function MiniChart({ data }: { data: [string, number][] }) {
  const max = Math.max(...data.map(([, v]) => v), 1);
  return (
    <div className="relative mt-6 h-40">
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
        {[0, 25, 50, 75, 100].map((v) => (
          <div key={v} className="border-t border-slate-100" />
        ))}
      </div>
      <div className="relative flex h-full items-end gap-2">
        {data.map(([month, value]) => {
          const height = (value / max) * 100;
          return (
            <div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <div
                className="relative w-full rounded-t-lg bg-gradient-to-t from-blue-600 to-blue-400 shadow-sm"
                style={{ height: `${height}%`, minHeight: "8px" }}
              >
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white opacity-0 transition hover:opacity-100">
                  {(value / 1000).toFixed(0)}k
                </div>
              </div>
              <p className="truncate text-[10px] text-slate-500 sm:text-xs">{month.slice(5)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}