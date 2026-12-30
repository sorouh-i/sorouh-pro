"use client";
import { useMemo, useEffect, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import { Button } from "@/components/ui/button";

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

function startOfDay(d: Date): Date { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const daysSinceSat = (x.getDay() + 1) % 7;
  x.setDate(x.getDate() - daysSinceSat);
  return x;
}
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

const RANGE_LABEL_AR: Record<Range, string> = {
  today: "اليوم",
  week: "هذا الأسبوع",
  month: "هذا الشهر",
  quarter: "هذا الربع",
  year: "هذا العام",
  all: "كل الفترات",
};

const RANGE_LABEL_EN: Record<Range, string> = {
  today: "Today",
  week: "This week",
  month: "This month",
  quarter: "This quarter",
  year: "This year",
  all: "All periods",
};

export default function DistributionsPrintPage() {
  const { data, loading } = useLiveData<any>("/api/portal/data", 15000);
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

  useEffect(() => {
    if (typeof window === "undefined") return;
    const r = new URLSearchParams(window.location.search).get("range") as Range | null;
    if (r && ["today", "week", "month", "quarter", "year", "all"].includes(r)) setRange(r);
  }, []);

  const items: Item[] = useMemo(() => {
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
    return raw.map((item) => {
      cum += item.amount;
      return { ...item, cumulative: cum };
    });
  }, [data]);

  const filtered = useMemo(() => {
    const start = rangeStart(range);
    if (!start) return items;
    const s = toLocalDate(start);
    return items.filter((i) => i.date >= s);
  }, [items, range]);

  const total = filtered.reduce((s, i) => s + i.amount, 0);

  if (loading || !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-ink-muted" />
      </div>
    );
  }
  if (data.error) {
    return (
      <div dir={isAr ? "rtl" : "ltr"} lang={language} className="p-8 text-center text-danger">
        {isAr ? "لا يمكن عرض البيانات." : "Unable to display data."}
      </div>
    );
  }

  const investor = data.investor || {};
  const rangeLabel = isAr ? RANGE_LABEL_AR[range] : RANGE_LABEL_EN[range];

  return (
    <div
      className="force-light mx-auto max-w-4xl bg-surface p-6 print:p-0"
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
    >
      {/* Print button (hidden on print) */}
      <div className="mb-6 flex justify-end print:hidden">
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" />{" "}
          {isAr ? "طباعة / حفظ PDF" : "Print / Save PDF"}
        </Button>
      </div>

      {/* Header */}
      <div className="border-b border-line-strong pb-4">
        <h1 className="text-2xl font-bold text-ink">
          {isAr ? "كشف التوزيعات" : "Distributions statement"}
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          {isAr ? "المستثمر:" : "Investor:"}{" "}
          <span className="font-semibold">{investor.name || "—"}</span>
        </p>
        <p className="text-sm text-ink-tertiary">{investor.email || "—"}</p>
        <p className="mt-2 text-xs text-ink-muted">
          {isAr ? "الفترة:" : "Period:"} {rangeLabel} —{" "}
          {isAr ? "تاريخ الإصدار:" : "Issue date:"}{" "}
          {new Date().toLocaleDateString(locale)}
        </p>
      </div>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-line-strong p-3">
          <p className="text-xs text-ink-tertiary">
            {isAr ? "إجمالي التوزيعات" : "Total distributions"}
          </p>
          <p className="mt-1 text-lg font-bold text-ink">{money(total)}</p>
        </div>
        <div className="rounded-lg border border-line-strong p-3">
          <p className="text-xs text-ink-tertiary">
            {isAr ? "عدد التوزيعات" : "Number of distributions"}
          </p>
          <p className="mt-1 text-lg font-bold text-ink">{filtered.length}</p>
        </div>
        <div className="rounded-lg border border-line-strong p-3">
          <p className="text-xs text-ink-tertiary">
            {isAr ? "الرصيد الحالي" : "Current balance"}
          </p>
          <p className="mt-1 text-lg font-bold text-ink">{money(investor.balance || 0)}</p>
        </div>
      </div>

      {/* Table */}
      <div className="mt-6">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            {isAr ? "لا توجد توزيعات في هذه الفترة." : "No distributions in this period."}
          </p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-line-strong bg-surface-muted">
                <th className="px-2 py-2 text-start font-semibold text-ink">
                  {isAr ? "التاريخ" : "Date"}
                </th>
                <th className="px-2 py-2 text-start font-semibold text-ink">
                  {isAr ? "النوع" : "Type"}
                </th>
                <th className="px-2 py-2 text-start font-semibold text-ink">
                  {isAr ? "المبلغ" : "Amount"}
                </th>
                <th className="px-2 py-2 text-start font-semibold text-ink">
                  {isAr ? "المرجع" : "Reference"}
                </th>
                <th className="px-2 py-2 text-start font-semibold text-ink">
                  {isAr ? "التراكمي" : "Cumulative"}
                </th>
                <th className="px-2 py-2 text-start font-semibold text-ink">
                  {isAr ? "ملاحظة" : "Note"}
                </th>
              </tr>
            </thead>
            <tbody>
              {[...filtered].reverse().map((i) => (
                <tr key={`${i.type}-${i.id}`} className="border-b border-line">
                  <td className="px-2 py-2 tabular-nums whitespace-nowrap text-ink-secondary">
                    {new Date(i.date + "T00:00:00").toLocaleDateString(locale)}
                  </td>
                  <td className="px-2 py-2 text-ink-secondary">
                    {i.type === "profit"
                      ? isAr ? "ربح" : "Profit"
                      : isAr ? "سحب" : "Withdrawal"}
                  </td>
                  <td className="px-2 py-2 font-semibold tabular-nums text-ink">
                    {money(i.amount)}
                  </td>
                  <td className="px-2 py-2 font-mono text-xs text-ink-tertiary">{i.ref}</td>
                  <td className="px-2 py-2 tabular-nums text-ink-secondary">
                    {money(i.cumulative)}
                  </td>
                  <td className="px-2 py-2 text-xs text-ink-tertiary">{i.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer */}
      <div className="mt-8 border-t border-line-strong pt-3 text-center text-xs text-ink-muted">
        {isAr
          ? `صروح الاستثمار | SOROUH — كشف مُولَّد آلياً — ${new Date().toLocaleString(locale)}`
          : `Sorouh Investment | SOROUH — Automatically generated statement — ${new Date().toLocaleString(locale)}`}
      </div>
    </div>
  );
}
