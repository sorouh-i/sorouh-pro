"use client";
import { useMemo, useState } from "react";
import {
  Search, Loader2, TrendingUp, ArrowUpCircle, ArrowDownCircle, Download, Filter,
  ArrowUpDown, Receipt, Wallet,
} from "lucide-react";
import { formatSAR } from "@/lib/demo-data";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

type Tx = {
  id: string;
  date: string;
  type: "profit" | "withdraw" | "deposit" | "capital_adjustment";
  investorName: string;
  amount: number;
  note?: string;
  status: string;
  ref: string;
  balanceBefore?: number;
  balanceAfter?: number;
  direction?: "credit" | "debit";
  destinationName?: string;
  destinationLogoUrl?: string;
  currencyLogoUrl?: string;
  originalCurrency?: string;
  originalAmount?: number;
  transferReference?: string;
};

const dict = {
  ar: {
    title: "الحركات",
    subtitle: "سجل موحد لكل الأرباح والسحب والإيداع.",
    exportCsv: "تصدير CSV",
    loading: "جارٍ التحميل...",

    kpiProfit: "إجمالي الأرباح المضافة",
    kpiDeposit: "إجمالي الإيداعات",
    kpiWithdraw: "إجمالي السحوبات",
    kpiCapitalAdj: "تعديلات رأس المال",

    searchPlaceholder: "ابحث بالمستثمر أو المرجع أو الملاحظة...",
    filterAll: "الكل",
    filterProfit: "ربح",
    filterDeposit: "إيداع",
    filterWithdraw: "سحب",
    filterCapitalAdj: "تعديل رأس المال",

    thInvestor: "المستثمر",
    thAmount: "المبلغ",
    thType: "النوع",
    thStatus: "الحالة",
    thBank: "البنك / المنصة والعملة",
    thDate: "التاريخ",
    thRef: "المرجع",

    typeProfit: "ربح",
    typeDeposit: "إيداع",
    typeWithdraw: "سحب",
    typeCapitalAdj: "تعديل رأس المال",

    statusConfirmed: "مؤكد",
    statusPending: "قيد المراجعة",
    statusApproved: "معتمد",
    statusExecuted: "منفّذ",
    statusPosted: "مسجّل محاسبيًا",
    statusRejected: "مرفوض",

    before: "قبل",
    after: "بعد",
    noMatch: "لا توجد حركات مطابقة.",
    noData: "لا توجد بيانات للتصدير",

    csvDate: "التاريخ",
    csvType: "النوع",
    csvInvestor: "المستثمر",
    csvAmount: "المبلغ",
    csvStatus: "الحالة",
    csvRef: "المرجع",
  },
  en: {
    title: "Transactions",
    subtitle: "A unified log of all profits, withdrawals, and deposits.",
    exportCsv: "Export CSV",
    loading: "Loading...",

    kpiProfit: "Total profits added",
    kpiDeposit: "Total deposits",
    kpiWithdraw: "Total withdrawals",
    kpiCapitalAdj: "Capital adjustments",

    searchPlaceholder: "Search by investor, reference, or note...",
    filterAll: "All",
    filterProfit: "Profit",
    filterDeposit: "Deposit",
    filterWithdraw: "Withdraw",
    filterCapitalAdj: "Capital adjustment",

    thInvestor: "Investor",
    thAmount: "Amount",
    thType: "Type",
    thStatus: "Status",
    thBank: "Bank / platform & currency",
    thDate: "Date",
    thRef: "Reference",

    typeProfit: "Profit",
    typeDeposit: "Deposit",
    typeWithdraw: "Withdraw",
    typeCapitalAdj: "Capital adjustment",

    statusConfirmed: "Confirmed",
    statusPending: "Under review",
    statusApproved: "Approved",
    statusExecuted: "Executed",
    statusPosted: "Posted",
    statusRejected: "Rejected",

    before: "Before",
    after: "After",
    noMatch: "No matching transactions.",
    noData: "No data to export",

    csvDate: "Date",
    csvType: "Type",
    csvInvestor: "Investor",
    csvAmount: "Amount",
    csvStatus: "Status",
    csvRef: "Reference",
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

function getTypeMeta(t: Dict) {
  return {
    profit: { label: t.typeProfit, icon: TrendingUp, cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" },
    deposit: { label: t.typeDeposit, icon: ArrowDownCircle, cls: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400" },
    withdraw: { label: t.typeWithdraw, icon: ArrowUpCircle, cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400" },
    capital_adjustment: { label: t.typeCapitalAdj, icon: ArrowUpCircle, cls: "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-400" },
  } as const;
}

function getStatusMeta(t: Dict) {
  return {
    confirmed: { label: t.statusConfirmed, cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" },
    pending: { label: t.statusPending, cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400" },
    approved: { label: t.statusApproved, cls: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400" },
    executed: { label: t.statusExecuted, cls: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400" },
    posted: { label: t.statusPosted, cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" },
    rejected: { label: t.statusRejected, cls: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400" },
  } as const;
}

export default function TransactionsPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const typeMeta = useMemo(() => getTypeMeta(t), [t]);
  const statusMeta = useMemo(() => getStatusMeta(t), [t]);

  const { data, loading, lastSync } = useLiveData<{ transactions: Tx[] }>("/api/transactions", 30000);
  const [filter, setFilter] = useState<"all" | "profit" | "deposit" | "withdraw" | "capital_adjustment">("all");
  const [query, setQuery] = useState("");

  const txs = useMemo(() => {
    const all = data?.transactions || [];
    return all.filter((tx) => {
      if (filter !== "all" && tx.type !== filter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        tx.investorName.toLowerCase().includes(q) ||
        tx.ref.toLowerCase().includes(q) ||
        (tx.note || "").toLowerCase().includes(q)
      );
    });
  }, [data, filter, query]);

  const totals = useMemo(() => {
    const all = data?.transactions || [];
    return {
      count: all.length,
      profit: all.filter((x) => x.type === "profit").reduce((s, x) => s + x.amount, 0),
      withdraw: all.filter((x) => x.type === "withdraw").reduce((s, x) => s + x.amount, 0),
      deposit: all.filter((x) => x.type === "deposit").reduce((s, x) => s + x.amount, 0),
      capitalAdjustment: all.filter((x) => x.type === "capital_adjustment").reduce((s, x) => s + x.amount, 0),
    };
  }, [data]);

  function exportCSV() {
    if (txs.length === 0) {
      alert(t.noData);
      return;
    }
    const header = [t.csvDate, t.csvType, t.csvInvestor, t.csvAmount, t.csvStatus, t.csvRef];
    const rows = txs.map((x) => [
      x.date,
      typeMeta[x.type].label,
      x.investorName,
      x.amount,
      statusMeta[x.status as keyof typeof statusMeta]?.label || x.status,
      x.ref,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center" dir={dir}>
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  const kpiItems = [
    { label: t.kpiProfit, value: formatSAR(totals.profit), icon: TrendingUp, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400", valueColor: "text-emerald-700 dark:text-emerald-400" },
    { label: t.kpiDeposit, value: formatSAR(totals.deposit), icon: ArrowDownCircle, color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400", valueColor: "text-blue-700 dark:text-blue-400" },
    { label: t.kpiWithdraw, value: formatSAR(totals.withdraw), icon: ArrowUpCircle, color: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400", valueColor: "text-amber-700 dark:text-amber-400" },
    { label: t.kpiCapitalAdj, value: formatSAR(totals.capitalAdjustment), icon: Wallet, color: "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400", valueColor: "text-violet-700 dark:text-violet-400" },
  ];

  const filters = [
    { key: "all" as const, label: t.filterAll },
    { key: "profit" as const, label: t.filterProfit },
    { key: "deposit" as const, label: t.filterDeposit },
    { key: "withdraw" as const, label: t.filterWithdraw },
    { key: "capital_adjustment" as const, label: t.filterCapitalAdj },
  ];

  return (
    <div className="min-w-0 space-y-6" dir={dir} lang={language}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <Receipt className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.title}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <LiveSyncIndicator lastSync={lastSync} />
          <Button variant="outline" size="sm" onClick={exportCSV} disabled={txs.length === 0}>
            <Download className="h-4 w-4" /> {t.exportCsv}
          </Button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpiItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex items-center gap-2">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", item.color)}>
                  <Icon className="h-4 w-4" />
                </span>
                <p className="text-sm text-slate-500 dark:text-slate-400">{item.label}</p>
              </div>
              <p className={cn("mt-3 text-2xl font-bold tabular-nums", item.valueColor)}>
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className={cn("pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400", isAr ? "right-3" : "left-3")} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={cn(
              "w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm shadow-sm transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white",
              isAr ? "pr-10 pl-3" : "pl-10 pr-3"
            )}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                filter === f.key
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
              <tr className="border-b border-slate-100 dark:border-slate-700">
                <th className="px-4 py-3 text-start font-medium">{t.thInvestor}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thAmount}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thType}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thStatus}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thBank}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thDate}</th>
                <th className="px-4 py-3 text-end font-medium">{t.thRef}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {txs.map((x) => {
                const tm = typeMeta[x.type];
                const sm = statusMeta[x.status as keyof typeof statusMeta] || { label: x.status, cls: "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300" };
                const Icon = tm.icon;
                return (
                  <tr key={`${x.type}-${x.id}`} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {x.investorName}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatSAR(x.amount)}
                      {x.balanceBefore !== undefined && x.balanceAfter !== undefined && (
                        <span className="mt-1 block text-[10px] font-normal text-slate-500 dark:text-slate-400">
                          {t.before} {formatSAR(x.balanceBefore)} · {t.after} {formatSAR(x.balanceAfter)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", tm.cls)}>
                        <Icon className="h-3 w-3" /> {tm.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", sm.cls)}>
                        {sm.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-2">
                        {x.destinationLogoUrl && (
                          <img src={x.destinationLogoUrl} alt="" className="h-5 w-5 rounded object-contain" />
                        )}
                        {x.destinationName || "—"}
                        {x.currencyLogoUrl && (
                          <img src={x.currencyLogoUrl} alt="" className="h-4 w-4 rounded-full object-contain" />
                        )}
                        {x.originalCurrency || "SAR"}
                      </span>
                      {x.transferReference && (
                        <span className="mt-1 block font-mono text-[10px]">{x.transferReference}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-400">
                      {x.date ? new Date(x.date).toLocaleString(dateLocale, { dateStyle: "medium", timeStyle: "short" }) : "—"}
                    </td>
                    <td className="px-4 py-3 text-end font-mono text-xs text-slate-400">
                      {x.ref}
                    </td>
                  </tr>
                );
              })}
              {txs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
                      <ArrowUpDown className="h-6 w-6 text-slate-400" />
                    </div>
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t.noMatch}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}