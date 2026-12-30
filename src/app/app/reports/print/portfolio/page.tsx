"use client";
import { useEffect, useState } from "react";
import { Printer, ArrowRight, ArrowLeft, Loader2, X } from "lucide-react";
import { formatSAR } from "@/lib/demo-data";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    loading: "جارٍ التحميل...",
    close: "إغلاق",
    print: "طباعة / حفظ PDF",
    reportTitle: "تقرير المحفظة الشامل",
    issuedAt: "تاريخ الإصدار:",
    time: "الوقت:",
    kpiInvestors: "المستثمرون",
    kpiFunds: "الأموال المُدارة",
    kpiProfits: "إجمالي الأرباح",
    kpiPending: "طلبات معلقة",
    detailsTitle: "تفاصيل المستثمرين",
    thIndex: "#",
    thName: "الاسم",
    thEmail: "البريد",
    thBalance: "الرصيد",
    thProfits: "الأرباح",
    thEntries: "القيود",
    thStatus: "الحالة",
    statusActive: "نشط",
    statusSuspended: "معلق",
    footerLine1: "هذا التقرير صادر عن InvestorDesk — نظام إدارة علاقات المستثمرين",
    footerLine2: "© {year} InvestorDesk. جميع الحقوق محفوظة.",
    empty: "لا يوجد مستثمرون.",
  },
  en: {
    loading: "Loading...",
    close: "Close",
    print: "Print / Save as PDF",
    reportTitle: "Comprehensive portfolio report",
    issuedAt: "Issued on:",
    time: "Time:",
    kpiInvestors: "Investors",
    kpiFunds: "Managed funds",
    kpiProfits: "Total profits",
    kpiPending: "Pending requests",
    detailsTitle: "Investor details",
    thIndex: "#",
    thName: "Name",
    thEmail: "Email",
    thBalance: "Balance",
    thProfits: "Profits",
    thEntries: "Entries",
    thStatus: "Status",
    statusActive: "Active",
    statusSuspended: "Suspended",
    footerLine1: "This report is issued by InvestorDesk — investor relations management system",
    footerLine2: "© {year} InvestorDesk. All rights reserved.",
    empty: "No investors.",
  },
} as const;

export default function PrintPortfolioPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/reports/portfolio", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-2 p-10 text-center text-slate-500" dir={dir}>
        <Loader2 className="h-5 w-5 animate-spin" />
        {t.loading}
      </div>
    );
  }

  const kpiItems = [
    { label: t.kpiInvestors, value: String(data.totals.investors), tone: "text-slate-900" },
    { label: t.kpiFunds, value: formatSAR(data.totals.funds), tone: "text-slate-900" },
    { label: t.kpiProfits, value: formatSAR(data.totals.profits), tone: "text-emerald-700" },
    { label: t.kpiPending, value: String(data.totals.pendingRequests), tone: "text-amber-700" },
  ];

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="mx-auto max-w-4xl bg-white p-8 print:p-0 print:max-w-none" dir={dir} lang={language}>
      {/* شريط الأدوات */}
      <div className="no-print mb-8 flex items-center justify-between border-b border-slate-200 pb-4">
        <button
          onClick={() => window.close()}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <BackIcon className="h-4 w-4" /> {t.close}
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          <Printer className="h-4 w-4" /> {t.print}
        </button>
      </div>

      {/* الترويسة */}
      <div className="mb-8 flex items-center justify-between border-b-2 border-slate-900 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              ID
            </div>
            <h1 className="text-2xl font-bold text-slate-900">InvestorDesk</h1>
          </div>
          <p className="mt-2 text-base text-slate-600">{t.reportTitle}</p>
        </div>
        <div className={cn("space-y-1 text-xs text-slate-500", isAr ? "text-left" : "text-right")}>
          <p>{t.issuedAt} {new Date().toLocaleDateString(dateLocale)}</p>
          <p>{t.time} {new Date().toLocaleTimeString(dateLocale, { hour: "2-digit", minute: "2-digit" })}</p>
        </div>
      </div>

      {/* KPI */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {kpiItems.map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-1 text-xs text-slate-500">{k.label}</p>
            <p className={cn("text-xl font-bold tabular-nums", k.tone)}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* الجدول */}
      <h2 className="mb-3 text-lg font-bold text-slate-900">{t.detailsTitle}</h2>
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="table-standard w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="w-12 px-3 py-2.5 text-center font-medium">{t.thIndex}</th>
              <th className={cn("px-3 py-2.5 font-medium", isAr ? "text-right" : "text-left")}>{t.thName}</th>
              <th className={cn("px-3 py-2.5 font-medium", isAr ? "text-right" : "text-left")}>{t.thEmail}</th>
              <th className={cn("px-3 py-2.5 font-medium", isAr ? "text-right" : "text-left")}>{t.thBalance}</th>
              <th className={cn("px-3 py-2.5 font-medium", isAr ? "text-right" : "text-left")}>{t.thProfits}</th>
              <th className="px-3 py-2.5 text-center font-medium">{t.thEntries}</th>
              <th className="px-3 py-2.5 text-center font-medium">{t.thStatus}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.perInvestor.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                  {t.empty}
                </td>
              </tr>
            ) : (
              data.perInvestor.map((i: any, idx: number) => (
                <tr key={i.id} className="hover:bg-slate-50/50">
                  <td className="px-3 py-2.5 text-center text-slate-500">{idx + 1}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-900">{i.name}</td>
                  <td className="px-3 py-2.5 text-slate-500" dir="ltr">{i.email}</td>
                  <td className="px-3 py-2.5 font-semibold tabular-nums text-slate-900">{formatSAR(i.balance)}</td>
                  <td className="px-3 py-2.5 tabular-nums text-emerald-700">{formatSAR(i.totalProfits)}</td>
                  <td className="px-3 py-2.5 text-center tabular-nums text-slate-600">{i.profitEntries}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                        i.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      )}
                    >
                      {i.status === "active" ? t.statusActive : t.statusSuspended}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* الفوتر */}
      <div className="mt-12 border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
        <p>{t.footerLine1}</p>
        <p className="mt-1">{t.footerLine2.replace("{year}", String(new Date().getFullYear()))}</p>
      </div>
    </div>
  );
}