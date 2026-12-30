"use client";
import { useEffect, useState, useMemo } from "react";
import {
  Plus, Search, Loader2, Download, AlertTriangle, TrendingUp,
  Users, Receipt, FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatSAR } from "@/lib/demo-data";
import { AddProfitModal } from "./AddProfitModal";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    title: "الأرباح",
    subtitle: "{e} قيد — {i} مستثمر — إجمالي {t}",
    exportCsv: "تصدير CSV",
    addProfit: "إضافة ربح",
    warn: "بعد حفظ أي قيد، لا يمكن تعديله أو حذفه من قِبل المستثمر. التعديل والتصحيح يتمّان من المدير فقط عبر قيد عكسي.",
    searchPlaceholder: "ابحث بالمستثمر أو الملاحظة...",
    empty: "لا توجد أرباح مطابقة.",
    unknownInvestor: "غير معروف",
    entriesOne: "{n} قيد",
    total: "الإجمالي",
    thDate: "التاريخ",
    thAmount: "المبلغ",
    thNote: "الملاحظة",
    noExport: "لا توجد أرباح للتصدير",
    csvDate: "التاريخ",
    csvInvestor: "المستثمر",
    csvEmail: "البريد",
    csvAmount: "المبلغ (ر.س)",
    csvNote: "الملاحظة",
  },
  en: {
    title: "Profits",
    subtitle: "{e} entry(ies) — {i} investor(s) — total {t}",
    exportCsv: "Export CSV",
    addProfit: "Add profit",
    warn: "After an entry is saved, it cannot be edited or deleted by the investor. Edits and corrections are done by the manager only via a reversing entry.",
    searchPlaceholder: "Search by investor or note...",
    empty: "No matching profits.",
    unknownInvestor: "Unknown",
    entriesOne: "{n} entry(ies)",
    total: "Total",
    thDate: "Date",
    thAmount: "Amount",
    thNote: "Note",
    noExport: "No profits to export",
    csvDate: "Date",
    csvInvestor: "Investor",
    csvEmail: "Email",
    csvAmount: "Amount (SAR)",
    csvNote: "Note",
  },
} as const;

export function ProfitsClient() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const [profits, setProfits] = useState<any[]>([]);
  const [investors, setInvestors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [openAdd, setOpenAdd] = useState(false);

  function exportProfitsCSV() {
    if (profits.length === 0) {
      alert(t.noExport);
      return;
    }

    const header = [t.csvDate, t.csvInvestor, t.csvEmail, t.csvAmount, t.csvNote];

    const rows = profits.map((p: any) => {
      const inv = investors.find((i) => i.id === p.investorId);
      return [
        p.date || "",
        inv?.name || "—",
        inv?.email || "—",
        p.amount || 0,
        p.note || "",
      ];
    });

    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `profits-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function loadData() {
    setLoading(true);
    const [pRes, iRes] = await Promise.all([
      fetch("/api/profits"),
      fetch("/api/investors"),
    ]);
    const pData = await pRes.json();
    const iData = await iRes.json();
    setProfits(pData.profits || []);
    setInvestors(iData.investors || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, { name: string; total: number; entries: any[] }>();
    profits.forEach((p) => {
      const inv = investors.find((i) => i.id === p.investorId);
      const name = inv?.name ?? t.unknownInvestor;
      const key = p.investorId;
      if (!map.has(key)) map.set(key, { name, total: 0, entries: [] });
      const g = map.get(key)!;
      g.total += p.amount;
      g.entries.push(p);
    });
    return Array.from(map.values())
      .map((g) => ({
        ...g,
        entries: g.entries.sort((a, b) => (a.date < b.date ? 1 : -1)),
      }))
      .filter((g) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          g.name.toLowerCase().includes(q) ||
          g.entries.some((e: any) => (e.note || "").toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.total - a.total);
  }, [profits, investors, query, t]);

  const grandTotal = grouped.reduce((s, g) => s + g.total, 0);
  const totalEntries = profits.length;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center" dir={dir}>
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6" dir={dir} lang={language}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.title}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {t.subtitle
              .replace("{e}", String(totalEntries))
              .replace("{i}", String(grouped.length))
              .replace(
                "{t}",
                formatSAR(grandTotal)
              )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportProfitsCSV}
            disabled={profits.length === 0}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            {t.exportCsv}
          </button>
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="h-4 w-4" /> {t.addProfit}
          </Button>
        </div>
      </div>

      {/* Warning banner */}
      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t.warn}</span>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          className={cn(
            "pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400",
            isAr ? "right-3" : "left-3"
          )}
        />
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

      {/* Empty */}
      {grouped.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
            <Receipt className="h-8 w-8 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t.empty}</p>
        </div>
      )}

      {/* Grouped cards */}
      <div className="space-y-4">
        {grouped.map((g) => (
          <div
            key={g.name}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
          >
            {/* Group header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/50">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-400">
                  {g.name[0]}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">
                    {g.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.entriesOne.replace("{n}", String(g.entries.length))}
                  </p>
                </div>
              </div>
              <div className={cn("shrink-0", isAr ? "text-left" : "text-right")}>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.total}</p>
                <p className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatSAR(g.total)}
                </p>
              </div>
            </div>

            {/* Entries table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-slate-500 dark:text-slate-400">
                  <tr className="border-b border-slate-100 dark:border-slate-700">
                    <th className="px-4 py-2.5 text-start font-medium">{t.thDate}</th>
                    <th className="px-4 py-2.5 text-start font-medium">{t.thAmount}</th>
                    <th className="px-4 py-2.5 text-start font-medium">{t.thNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                  {g.entries.map((p: any) => (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30"
                    >
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-600 dark:text-slate-400">
                        {p.date
                          ? new Date(p.date).toLocaleDateString(dateLocale)
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatSAR(p.amount)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                        {p.note || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {openAdd && (
        <AddProfitModal
          investors={investors}
          onClose={() => setOpenAdd(false)}
          onSuccess={() => {
            setOpenAdd(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}