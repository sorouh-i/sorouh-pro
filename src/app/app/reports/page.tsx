"use client";
import { useState } from "react";
import Link from "next/link";
import {
  FileText, TrendingUp, Users, Printer, Loader2, ArrowLeft, ArrowRight,
  Clock, Briefcase, Wallet, BarChart3, ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveData } from "@/lib/use-live-data";
import { formatSAR } from "@/lib/demo-data";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    title: "التقارير",
    subtitle: "توليد تقارير أداء جاهزة للطباعة أو الحفظ كـ PDF.",
    portfolioTitle: "تقرير المحفظة الشهري",
    portfolioSubtitle: "ملخص شامل لكل المستثمرين الأرصدة والأرباح.",
    generateReport: "توليد التقرير",
    loading: "جارٍ التحميل...",
    kpiInvestors: "المستثمرون",
    kpiFunds: "الأموال المُدارة",
    kpiProfits: "إجمالي الأرباح",
    kpiPending: "طلبات معلقة",
    investorReportTitle: "تقرير أداء مستثمر",
    investorReportSubtitle: "اختر مستثمراً لتوليد تقريره التفصيلي.",
    pickInvestor: "اختر مستثمراً...",
    generate: "توليد",
    quickReport: "تقرير سريع",
  },
  en: {
    title: "Reports",
    subtitle: "Generate performance reports ready to print or save as PDF.",
    portfolioTitle: "Monthly portfolio report",
    portfolioSubtitle: "A full summary of every investor's balance and profits.",
    generateReport: "Generate report",
    loading: "Loading...",
    kpiInvestors: "Investors",
    kpiFunds: "Managed funds",
    kpiProfits: "Total profits",
    kpiPending: "Pending requests",
    investorReportTitle: "Investor performance report",
    investorReportSubtitle: "Pick an investor to generate their detailed report.",
    pickInvestor: "Select an investor...",
    generate: "Generate",
    quickReport: "Quick report",
  },
} as const;

export default function ReportsPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";

  const { data: portfolio, loading: loadingPortfolio } = useLiveData<any>("/api/reports/portfolio", 60000);
  const { data: invData, loading: loadingInv } = useLiveData<any>("/api/investors", 30000);

  const investors = invData?.investors || [];
  const [selectedInvestor, setSelectedInvestor] = useState<string>("");

  function printPortfolio() {
    window.open("/app/reports/print/portfolio", "_blank");
  }

  function printInvestor(id: string) {
    window.open(`/app/reports/print/investor/${id}`, "_blank");
  }

  const kpiItems = portfolio
    ? [
        {
          key: "investors",
          label: t.kpiInvestors,
          value: String(portfolio.totals.investors),
          icon: Users,
          color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400",
        },
        {
          key: "funds",
          label: t.kpiFunds,
          value: formatSAR(portfolio.totals.funds),
          icon: Briefcase,
          color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400",
        },
        {
          key: "profits",
          label: t.kpiProfits,
          value: formatSAR(portfolio.totals.profits),
          icon: TrendingUp,
          color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
        },
        {
          key: "pending",
          label: t.kpiPending,
          value: String(portfolio.totals.pendingRequests),
          icon: Clock,
          color: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
        },
      ]
    : [];

  return (
    <div className="min-w-0 space-y-6" dir={dir} lang={language}>
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
            <BarChart3 className="h-4 w-4" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {t.title}
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          {t.subtitle}
        </p>
      </div>

      {/* Portfolio report */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                {t.portfolioTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t.portfolioSubtitle}
              </p>
            </div>
          </div>
          <Button onClick={printPortfolio} disabled={loadingPortfolio}>
            <Printer className="h-4 w-4" /> {t.generateReport}
          </Button>
        </div>

        {loadingPortfolio ? (
          <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 dark:border-slate-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t.loading}
          </div>
        ) : portfolio ? (
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 p-5 sm:grid-cols-4 dark:border-slate-700">
            {kpiItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-shadow hover:shadow-sm dark:border-slate-700 dark:bg-slate-900/30"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", item.color)}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                  </div>
                  <p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Investor report */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                {t.investorReportTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t.investorReportSubtitle}
              </p>
            </div>
          </div>

          {loadingInv ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t.loading}
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <select
                  value={selectedInvestor}
                  onChange={(e) => setSelectedInvestor(e.target.value)}
                  className="min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">{t.pickInvestor}</option>
                  {investors.map((i: any) => (
                    <option key={i.id} value={i.id}>
                      {i.name} — {i.email}
                    </option>
                  ))}
                </select>
                <Button
                  onClick={() => selectedInvestor && printInvestor(selectedInvestor)}
                  disabled={!selectedInvestor}
                >
                  <Printer className="h-4 w-4" /> {t.generate}
                </Button>
              </div>

              <div className="mt-4 space-y-2">
                {investors.slice(0, 5).map((i: any) => (
                  <Link
                    key={i.id}
                    href={`/app/investors/${i.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-2.5 text-sm transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/30"
                  >
                    <span className="truncate text-slate-700 dark:text-slate-200">
                      {i.name}
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        printInvestor(i.id);
                      }}
                      className="flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      <Printer className="h-3 w-3" /> {t.quickReport}
                    </button>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}