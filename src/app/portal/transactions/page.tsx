"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Loader2,
  Search,
  Wallet,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { formatSAR } from "@/lib/demo-data";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

type Tx = {
  id: string;
  date: string;
  type: string;
  amount: number;
  note?: string;
  status: string;
  ref: string;
  originalAmount?: number;
  originalCurrency?: string;
  destinationName?: string;
  destinationLogoUrl?: string;
  currencyLogoUrl?: string;
  currencyName?: string;
  currencySymbol?: string;
  network?: string;
  requestReference?: string;
  transferReference?: string;
};

const labelsAr: Record<string, string> = {
  deposit: "طلب إيداع",
  withdraw: "طلب سحب",
  profit: "ربح",
  capital_adjustment: "تعديل رأس المال",
};

const labelsEn: Record<string, string> = {
  deposit: "Deposit request",
  withdraw: "Withdrawal request",
  profit: "Profit",
  capital_adjustment: "Capital adjustment",
};

const statesAr: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "تمت الموافقة",
  awaiting_transfer: "بانتظار التحويل",
  executed: "تمت الموافقة",
  completed: "تمت الموافقة",
  posted: "مسجل محاسبياً",
  confirmed: "مؤكد",
  rejected: "مرفوض",
  cancelled: "ملغي",
};

const statesEn: Record<string, string> = {
  pending: "Pending review",
  approved: "Approved",
  awaiting_transfer: "Awaiting transfer",
  executed: "Approved",
  completed: "Approved",
  posted: "Posted",
  confirmed: "Confirmed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const stateClass: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200/60",
  approved: "bg-[#EAF7EE] text-[#2E7D4F] border-[#CDEBD8]",
  awaiting_transfer: "bg-orange-50 text-orange-700 border-orange-200/60",
  executed: "bg-[#EAF7EE] text-[#2E7D4F] border-[#CDEBD8]",
  completed: "bg-[#EAF7EE] text-[#2E7D4F] border-[#CDEBD8]",
  posted: "bg-[#EAF7EE] text-[#2E7D4F] border-[#CDEBD8]",
  confirmed: "bg-[#EAF7EE] text-[#2E7D4F] border-[#CDEBD8]",
  rejected: "bg-[#FDECEC] text-[#B42318] border-[#F9D0D0]",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

export default function InvestorTransactionsPage() {
  const { data, loading } = useLiveData<{ transactions: Tx[] }>(
    "/api/portal/transactions",
    15000
  );
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const labels = isAr ? labelsAr : labelsEn;
  const states = isAr ? statesAr : statesEn;

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const money = (value: number) => {
    let formatted = formatSAR(Number(value) || 0);
    if (isAr) return formatted;
    return formatted
      .replace(/ر\.?\s*س/g, "SAR")
      .replace(/ريال سعودي/g, "SAR");
  };

  const rows = useMemo(
    () =>
      (data?.transactions || []).filter(
        (item) =>
          (filter === "all" || item.type === filter) &&
          (!query.trim() ||
            [
              item.destinationName,
              item.ref,
              item.note,
              item.transferReference,
              item.requestReference,
            ].some((value) =>
              String(value || "")
                .toLowerCase()
                .includes(query.toLowerCase())
            ))
      ),
    [data, filter, query]
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="mx-auto max-w-6xl space-y-5"
    >
      <header>
        <div className="flex items-center gap-2">
          <Wallet className="h-6 w-6 text-emerald-600" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {isAr ? "الحركات المالية" : "Financial Transactions"}
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {isAr
            ? "سجل عمليات الإيداع والسحب والأرباح المسجلة على حسابك"
            : "Record of deposit, withdrawal, and profit transactions on your account"}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? "ابحث بالبنك أو المنصة أو المرجع"
                : "Search by bank, platform, or reference"
            }
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 ps-9 pe-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        {["all", "deposit", "withdraw", "profit", "capital_adjustment"].map(
          (value) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`rounded-xl px-3 py-2 text-sm ${
                filter === value
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800"
              }`}
            >
              {value === "all" ? (isAr ? "الكل" : "All") : labels[value]}
            </button>
          )
        )}
      </div>

      <div className="space-y-3">
        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            {isAr ? "لا توجد حركات مطابقة." : "No matching transactions."}
          </div>
        ) : (
          rows.map((item) => {
            const isRejected = item.status === "rejected";
            const isApproved = [
              "approved",
              "executed",
              "completed",
              "posted",
              "confirmed",
            ].includes(item.status);
            const isPending =
              item.status === "pending" || item.status === "awaiting_transfer";
            const isDeposit = item.type === "deposit" || item.type === "profit";
            const isNegative = item.type === "withdraw" || isRejected;

            const amountValue = item.originalAmount
              ? `${item.originalCurrency || "USDT"} ${item.originalAmount.toFixed(2)}`
              : money(item.amount);
            const amountText = `${amountValue}${isDeposit ? "+" : "-"}`;

            const d = item.date ? new Date(item.date) : null;
            const dateStr =
              d && !Number.isNaN(d.getTime())
                ? `${d.toLocaleDateString(
                    isAr ? "ar-SA-u-ca-gregory" : "en-US",
                    {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                    }
                  )} ${d.toLocaleTimeString(locale, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}`
                : "—";

            return (
              <article
                key={`${item.type}:${item.id}`}
                className="flex items-center justify-between gap-3 rounded-[1.4rem] border border-slate-100 bg-white px-4 py-4 shadow-[0_4px_16px_rgba(15,23,42,0.06)] transition hover:shadow-[0_6px_20px_rgba(15,23,42,0.09)] dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                      isNegative
                        ? "bg-[#FDECEC] text-[#B42318]"
                        : "bg-[#EAF7EE] text-[#2E7D4F]"
                    }`}
                  >
                    {item.destinationLogoUrl ? (
                      <img
                        src={item.destinationLogoUrl}
                        alt=""
                        className="h-8 w-8 object-contain"
                      />
                    ) : isNegative ? (
                      <ArrowUp className="h-7 w-7" />
                    ) : (
                      <ArrowDown className="h-7 w-7" />
                    )}
                  </span>

                  <div className="min-w-0 text-start">
                    <p className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                      {labels[item.type] || item.type}
                      {item.destinationName ? ` · ${item.destinationName}` : ""}
                    </p>
                    <p
                      className={`mt-1 text-lg font-extrabold tabular-nums ${
                        isNegative ? "text-[#B42318]" : "text-[#2E7D4F]"
                      }`}
                      dir="ltr"
                    >
                      {amountText}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2 border-s border-slate-100 ps-3 dark:border-slate-700 sm:ps-4">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                      stateClass[item.status] ||
                      "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    {isRejected ? (
                      <Ban className="h-4 w-4" />
                    ) : isApproved ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                    {states[item.status] || item.status}
                  </span>

                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <Calendar className="h-4 w-4 text-slate-500" />
                    <span dir="ltr">{dateStr}</span>
                  </span>
                </div>

                <ChevronLeft
                  className={cn(
                    "h-5 w-5 shrink-0 text-slate-700 transition dark:text-slate-300",
                    !isAr && "rotate-180"
                  )}
                />
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
