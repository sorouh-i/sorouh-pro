"use client";
import { useMemo, useState } from "react";
import {
  Wallet, TrendingUp, Download, Loader2, Printer, BarChart3,
  ArrowDownCircle, ArrowUpCircle, Calendar, Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

type Range = "today" | "week" | "month" | "quarter" | "year" | "all";

type Item = {
  id: string;
  type: "profit" | "withdraw";
  date: string;
  amount: number;
  note: string;
  ref: string;
  cumulative: number;
};

const RANGES: { key: Range; labelAr: string; labelEn: string }[] = [
  { key: "today", labelAr: "اليوم", labelEn: "Today" },
  { key: "week", labelAr: "الأسبوع", labelEn: "Week" },
  { key: "month", labelAr: "الشهر", labelEn: "Month" },
  { key: "quarter", labelAr: "الربع", labelEn: "Quarter" },
  { key: "year", labelAr: "العام", labelEn: "Year" },
  { key: "all", labelAr: "الكل", labelEn: "All" },
];

function startOfDay(d: Date): Date { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function startOfWeek(d: Date): Date { const x = startOfDay(d); const daysSinceSat = (x.getDay() + 1) % 7; x.setDate(x.getDate() - daysSinceSat); return x; }
function startOfMonth(d: Date): Date { return new Date(d.getFullYear(), d.getMonth(), 1); }
function startOfQuarter(d: Date): Date { return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1); }
function startOfYear(d: Date): Date { return new Date(d.getFullYear(), 0, 1); }

function rangeStart(range: Range): Date | null {
  const now = new Date();
  switch (range) {
    case "today": return startOfDay(now);
    case "week": return startOfWeek(now);
    case "month": return startOfMonth(now);
    case "quarter": return startOfQuarter(now);
    case "year": return startOfYear(now);
    case "all": return null;
  }
}

function toLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fmtShort(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (abs >= 1e3) return Math.round(n / 1e3) + "K";
  return String(Math.round(n));
}

export default function DistributionsPage() {
  const { data, loading, lastSync } = useLiveData<any>("/api/portal/data", 15000);
  const { format: formatCurrency } = useCurrency();
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const money = (value: number) => {
    let formatted = formatCurrency(Number(value) || 0);
    if (formatted === "—") return formatted;
    if (!isAr) {
      formatted = formatted
        .replace(/ر\.?\s*س/g, "SAR")
        .replace(/ريال سعودي/g, "SAR");
    }
    return formatted;
  };

  const [range, setRange] = useState<Range>("all");

  const allItems: Item[] = useMemo(() => {
    if (!data) return [];
    const profits = data.profits || [];
    const requests = data.requests || [];
    const raw: Omit<Item, "cumulative">[] = [];

    profits.forEach((p: any) => {
      raw.push({
        id: String(p.id || ""),
        type: "profit",
        date: (p.date || "").slice(0, 10),
        amount: p.amount || 0,
        note: p.note || "",
        ref: String(p.id || ""),
      });
    });

    requests
      .filter((r: any) => r.type === "withdraw" && r.status === "executed")
      .forEach((r: any) => {
        raw.push({
          id: String(r.id || ""),
          type: "withdraw",
          date: (r.executedAt || r.decidedAt || r.createdAt || "").slice(0, 10),
          amount: r.amount || 0,
          note: r.note || "",
          ref: String(r.bankRef || r.id || ""),
        });
      });

    raw.sort((a, b) => a.date.localeCompare(b.date));
    let cum = 0;
    return raw.map((item) => { cum += item.amount; return { ...item, cumulative: cum }; });
  }, [data]);

  const filtered = useMemo(() => {
    const start = rangeStart(range);
    if (!start) return allItems;
    const s = toLocalDate(start);
    return allItems.filter((i) => i.date >= s);
  }, [allItems, range]);

  const kpis = useMemo(() => {
    const total = filtered.reduce((s, i) => s + i.amount, 0);
    const count = filtered.length;
    const avg = count > 0 ? total / count : 0;
    const last = filtered.length > 0 ? filtered[filtered.length - 1] : null;
    return { total, count, avg, last };
  }, [filtered]);

  const chartBuckets = useMemo(() => {
    if (filtered.length < 2) return [] as Array<[string, number]>;
    const map = new Map<string, number>();
    filtered.forEach((i) => {
      const k = i.date.slice(0, 7);
      map.set(k, (map.get(k) || 0) + i.amount);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  }, [filtered]);

  function exportCSV() {
    if (filtered.length === 0) {
      alert(isAr ? "لا توجد توزيعات للتصدير" : "No distributions to export");
      return;
    }
    const header = isAr
      ? ["التاريخ", "النوع", "المبلغ", "المرجع", "الإجمالي التراكمي", "الملاحظة"]
      : ["Date", "Type", "Amount", "Reference", "Cumulative total", "Note"];
    const rows = filtered.map((i) => [
      i.date,
      i.type === "profit" ? (isAr ? "ربح" : "Profit") : (isAr ? "سحب" : "Withdrawal"),
      i.amount,
      i.ref,
      i.cumulative,
      i.note,
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `distributions-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading || !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-ink-muted" />
      </div>
    );
  }
  if (data.error) {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        lang={language}
        className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-center"
      >
        <p className="font-semibold text-danger">
          {isAr ? "لا يمكن عرض البيانات" : "Unable to display data"}
        </p>
        <p className="mt-2 text-sm text-danger/80">
          {data.reason ||
            (isAr
              ? "حسابك غير مصرّح له بالوصول."
              : "Your account is not authorized to access this data.")}
        </p>
      </div>
    );
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">
            {isAr ? "التوزيعات" : "Distributions"}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {isAr
              ? "سجل كامل للتوزيعات المالية المستلمة من المحفظة."
              : "A complete record of financial distributions received from the portfolio."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LiveSyncIndicator lastSync={lastSync} />
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-muted"
          >
            <Download className="h-4 w-4" /> CSV
          </button>
          <a href={`/portal/distributions/print?range=${range}`} target="_blank" rel="noopener noreferrer">
            <Button variant="outline">
              <Printer className="h-4 w-4" />{" "}
              {isAr ? "كشف PDF" : "PDF statement"}
            </Button>
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-secondary">
              {isAr ? "إجمالي التوزيعات" : "Total distributions"}
            </p>
            <Wallet className="h-5 w-5 text-brand-500" />
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-brand-500">{money(kpis.total)}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-secondary">
              {isAr ? "عدد التوزيعات" : "Number of distributions"}
            </p>
            <TrendingUp className="h-5 w-5 text-info" />
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-ink">{kpis.count}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-secondary">
              {isAr ? "المتوسط" : "Average"}
            </p>
            <Filter className="h-5 w-5 text-info" />
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-ink">{money(kpis.avg)}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-secondary">
              {isAr ? "آخر توزيع" : "Last distribution"}
            </p>
            <Calendar className="h-5 w-5 text-warning" />
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-ink">
            {kpis.last ? money(kpis.last.amount) : "—"}
          </p>
          {kpis.last && (
            <p className="mt-1 text-xs text-ink-muted">
              {new Date(kpis.last.date).toLocaleDateString(locale)}
            </p>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition",
              range === r.key
                ? "bg-brand-600 text-on-brand shadow-sm"
                : "border border-line-strong bg-surface text-ink-secondary hover:bg-surface-muted"
            )}
          >
            {isAr ? r.labelAr : r.labelEn}
          </button>
        ))}
      </div>

      {/* Chart */}
      {chartBuckets.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface shadow-sm">
          <div className="border-b border-line/60 px-5 py-4">
            <h2 className="font-semibold text-ink flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-brand-500" />
              {isAr ? "التوزيعات الشهرية" : "Monthly distributions"}
            </h2>
          </div>
          <div className="p-5">
            <svg viewBox="0 0 800 220" className="w-full h-44">
              {(() => {
                const max = Math.max(...chartBuckets.map(([, v]) => v), 1);
                const W = 800, H = 220;
                const barArea = 40, padding = 20, gap = 8;
                const barW = (W - padding * 2 - gap * (chartBuckets.length - 1)) / chartBuckets.length;
                return chartBuckets.map(([month, val], i) => {
                  const barH = (val / max) * (H - 60);
                  const x = padding + i * (barW + gap);
                  const y = H - barArea - barH;
                  return (
                    <g key={month}>
                      <rect x={x} y={y} width={barW} height={barH} fill="rgb(var(--brand-500))" rx="4" opacity="0.9" />
                      <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="rgb(var(--text))">
                        {fmtShort(val)}
                      </text>
                      <text x={x + barW / 2} y={H - barArea + 18} textAnchor="middle" fontSize="10" fill="rgb(var(--text-tertiary))">
                        {month.slice(2)}
                      </text>
                    </g>
                  );
                });
              })()}
            </svg>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-line bg-surface shadow-sm">
        <div className="border-b border-line/60 px-5 py-4">
          <h2 className="font-semibold text-ink">
            {isAr ? "سجل التوزيعات" : "Distributions history"}{" "}
            {filtered.length > 0 && `(${filtered.length})`}
          </h2>
        </div>
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-tertiary">
            {isAr
              ? "لا توجد توزيعات في هذه الفترة."
              : "No distributions in this period."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-standard">
              <thead>
                <tr>
                  <th>{isAr ? "التاريخ" : "Date"}</th>
                  <th>{isAr ? "النوع" : "Type"}</th>
                  <th>{isAr ? "المبلغ" : "Amount"}</th>
                  <th>{isAr ? "المرجع" : "Reference"}</th>
                  <th>{isAr ? "الإجمالي التراكمي" : "Cumulative total"}</th>
                  <th>{isAr ? "ملاحظة" : "Note"}</th>
                </tr>
              </thead>
              <tbody>
                {[...filtered].reverse().map((i) => (
                  <tr key={`${i.type}-${i.id}`}>
                    <td className="text-ink-secondary tabular-nums whitespace-nowrap">
                      {new Date(i.date).toLocaleDateString(locale)}
                    </td>
                    <td>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                          i.type === "profit"
                            ? "bg-brand-500/15 text-brand-500"
                            : "bg-warning/15 text-warning"
                        )}
                      >
                        {i.type === "profit" ? (
                          <>
                            <ArrowDownCircle className="h-3 w-3" />{" "}
                            {isAr ? "ربح" : "Profit"}
                          </>
                        ) : (
                          <>
                            <ArrowUpCircle className="h-3 w-3" />{" "}
                            {isAr ? "سحب" : "Withdrawal"}
                          </>
                        )}
                      </span>
                    </td>
                    <td className="font-semibold tabular-nums text-ink">{money(i.amount)}</td>
                    <td className="text-xs font-mono text-ink-tertiary">{i.ref}</td>
                    <td className="tabular-nums text-ink-secondary">{money(i.cumulative)}</td>
                    <td className="text-ink-secondary max-w-xs truncate">{i.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
