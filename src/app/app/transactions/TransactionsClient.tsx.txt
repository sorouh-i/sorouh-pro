
"use client";
import { useMemo, useState } from "react";
import { ArrowUpCircle, ArrowDownCircle, TrendingUp, Search, Receipt, ArrowUpDown } from "lucide-react";
import {
  demoProfits,
  demoRequests,
  demoInvestors,
  DemoProfit,
  DemoRequest,
  DemoInvestor,
  formatSAR,
  requestStatusLabel,
} from "@/lib/demo-data";
import { useLocalStore } from "@/lib/local-store";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

type Tx = {
  id: string;
  date: string;
  type: "profit" | "deposit" | "withdraw";
  investorName: string;
  amount: number;
  status: string;
};

const dict = {
  ar: {
    title: "الحركات",
    subtitle: "{n} حركة — إجمالي {t}",
    searchPlaceholder: "ابحث بالمستثمر أو المرجع...",
    filterAll: "الكل",
    filterProfit: "ربح",
    filterDeposit: "إيداع",
    filterWithdraw: "سحب",
    thInvestor: "المستثمر",
    thAmount: "المبلغ",
    thType: "النوع",
    thStatus: "الحالة",
    thDate: "التاريخ",
    thRef: "المرجع",
    noMatch: "لا توجد حركات مطابقة.",
    statusProfit: "مؤكد",
    statusDeposit: "إيداع",
    statusWithdraw: "سحب",
    unknownInvestor: "—",
  },
  en: {
    title: "Transactions",
    subtitle: "{n} transaction(s) — total {t}",
    searchPlaceholder: "Search by investor or reference...",
    filterAll: "All",
    filterProfit: "Profit",
    filterDeposit: "Deposit",
    filterWithdraw: "Withdraw",
    thInvestor: "Investor",
    thAmount: "Amount",
    thType: "Type",
    thStatus: "Status",
    thDate: "Date",
    thRef: "Reference",
    noMatch: "No matching transactions.",
    statusProfit: "Confirmed",
    statusDeposit: "Deposit",
    statusWithdraw: "Withdraw",
    unknownInvestor: "—",
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

function statusColorFor(status: string): string {
  // Labels coming from requestStatusLabel are Arabic; map by matching.
  const key = status;
  const map: Record<string, string> = {
    "مؤكد": "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
    "Confirmed": "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
    "تمت الموافقة": "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400",
    "Approved": "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400",
    "تم التنفيذ": "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400",
    "Executed": "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400",
    "قيد المراجعة": "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    "Pending": "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    "مرفوض": "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400",
    "Rejected": "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400",
    "ملغى": "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300",
    "Cancelled": "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300",
  };
  return map[key] ?? "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300";
}

export function TransactionsClient() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const { data: profits } = useLocalStore<DemoProfit[]>("demo_profits", demoProfits);
  const { data: requests } = useLocalStore<DemoRequest[]>("demo_requests", demoRequests);
  const { data: investors } = useLocalStore<DemoInvestor[]>("demo_investors", demoInvestors);

  const [filter, setFilter] = useState<"all" | "profit" | "deposit" | "withdraw">("all");
  const [query, setQuery] = useState("");

  const txs: Tx[] = useMemo(() => {
    const list: Tx[] = [];

    profits.forEach((p) => {
      list.push({
        id: p.id,
        date: p.date,
        type: "profit",
        investorName: investors.find((i) => i.id === p.investorId)?.name ?? t.unknownInvestor,
        amount: p.amount,
        status: t.statusProfit,
      });
    });

    requests.forEach((r) => {
      if (r.type === "deposit" || r.type === "withdraw") {
        list.push({
          id: r.id,
          date: new Date(r.createdAt).toISOString().slice(0, 10),
          type: r.type,
          investorName: r.investorName,
          amount: r.amount ?? 0,
          status: isAr ? requestStatusLabel[r.status] : ({
            pending: "Pending",
            approved: "Approved",
            executed: "Executed",
            rejected: "Rejected",
            cancelled: "Cancelled",
          } as Record<string, string>)[r.status] || r.status,
        });
      }
    });

    return list
      .filter((x) => filter === "all" || x.type === filter)
      .filter((x) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return x.investorName.toLowerCase().includes(q) || x.id.toLowerCase().includes(q);
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [profits, requests, investors, filter, query, t, isAr]);

  const typeMeta: Record<Tx["type"], { label: string; icon: any; cls: string }> = {
    profit: { label: t.filterProfit, icon: TrendingUp, cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" },
    deposit: { label: t.filterDeposit, icon: ArrowDownCircle, cls: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400" },
    withdraw: { label: t.filterWithdraw, icon: ArrowUpCircle, cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400" },
  };

  const totalAmount = txs.reduce((s, x) => s + x.amount, 0);

  const filters = [
    { key: "all" as const, label: t.filterAll },
    { key: "profit" as const, label: t.filterProfit },
    { key: "deposit" as const, label: t.filterDeposit },
    { key: "withdraw" as const, label: t.filterWithdraw },
  ];

  return (
    <div className="min-w-0 space-y-6" dir={dir} lang={language}>
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
            <Receipt className="h-4 w-4" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {t.title}
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          {t.subtitle
            .replace("{n}", String(txs.length))
            .replace("{t}", formatSAR(totalAmount))}
        </p>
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
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-medium transition",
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
                <th className="px-4 py-3 text-start font-medium">{t.thDate}</th>
                <th className="px-4 py-3 text-end font-medium">{t.thRef}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {txs.map((x) => {
                const tm = typeMeta[x.type];
                const Icon = tm.icon;
                return (
                  <tr
                    key={`${x.id}-${x.type}`}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {x.investorName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatSAR(x.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", tm.cls)}>
                        <Icon className="h-3 w-3" />
                        {tm.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", statusColorFor(x.status))}>
                        {x.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-400">
                      {x.date ? new Date(x.date).toLocaleDateString(dateLocale) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-end font-mono text-xs text-slate-400">
                      {x.id}
                    </td>
                  </tr>
                );
              })}
              {txs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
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