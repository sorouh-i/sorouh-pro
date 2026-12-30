"use client";
import Link from "next/link";
import { useState } from "react";
import {
  Clock, ArrowLeft, ArrowRight, CheckCircle2, XCircle, Loader2, AlertCircle,
  Inbox, FileText, BadgeCheck,
} from "lucide-react";
import { formatSAR, formatRelative, requestTypeLabel } from "@/lib/demo-data";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    title: "صندوق الموافقات",
    subtitle: "كل طلب يمرّ بموافقتك. لا استثناءات.",
    loading: "جارٍ التحميل...",

    tabPending: "معلقة",
    tabApproved: "تمت الموافقة",
    tabRejected: "مرفوضة",

    empty: "لا توجد طلبات في هذا التبويب.",

    review: "مراجعة",
    view: "عرض",

    notePrefix: "ملاحظة المستثمر:",
    rejectionPrefix: "سبب الرفض:",

    executedAt: "تم التنفيذ",
    bankRef: "مرجع:",

    reqDeposit: "إيداع",
    reqWithdraw: "سحب",
    reqProfit: "ربح",
    reqOther: "طلب",
  },
  en: {
    title: "Approvals inbox",
    subtitle: "Every request passes through your approval. No exceptions.",
    loading: "Loading...",

    tabPending: "Pending",
    tabApproved: "Approved",
    tabRejected: "Rejected",

    empty: "No requests in this tab.",

    review: "Review",
    view: "View",

    notePrefix: "Investor note:",
    rejectionPrefix: "Rejection reason:",

    executedAt: "Executed",
    bankRef: "Ref:",

    reqDeposit: "Deposit",
    reqWithdraw: "Withdraw",
    reqProfit: "Profit",
    reqOther: "Request",
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

function reqTypeLabel(type: string, isAr: boolean, t: Dict): string {
  if (isAr) {
    return requestTypeLabel[type as keyof typeof requestTypeLabel] || type;
  }
  const map: Record<string, string> = {
    deposit: t.reqDeposit,
    withdraw: t.reqWithdraw,
    profit: t.reqProfit,
  };
  return map[type] || t.reqOther;
}

export function ApprovalsClient() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";

  const tabs = [
    { key: "pending", label: t.tabPending, icon: Clock },
    { key: "approved", label: t.tabApproved, icon: CheckCircle2 },
    { key: "rejected", label: t.tabRejected, icon: XCircle },
  ] as const;

  const { data, loading, lastSync } = useLiveData<{ requests: any[] }>("/api/requests", 30000);
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("pending");

  const requests = data?.requests || [];
  const filtered = requests.filter((r: any) => {
    if (tab === "pending") return r.status === "pending";
    if (tab === "approved") return r.status === "approved" || r.status === "executed";
    return r.status === "rejected";
  });

  const counts = {
    pending: requests.filter((r: any) => r.status === "pending").length,
    approved: requests.filter((r: any) => r.status === "approved" || r.status === "executed").length,
    rejected: requests.filter((r: any) => r.status === "rejected").length,
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center" dir={dir}>
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  const BackIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div className="min-w-0 space-y-6" dir={dir} lang={language}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <Inbox className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.title}
            </h1>
            {counts.pending > 0 && (
              <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white shadow-sm">
                {counts.pending}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <LiveSyncIndicator lastSync={lastSync} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          const active = tab === tb.key;
          return (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                active
                  ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                  : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {tb.label}
              {counts[tb.key] > 0 && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                    tb.key === "pending"
                      ? "bg-red-500 text-white motion-safe:animate-pulse"
                      : active
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  )}
                >
                  {counts[tb.key]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
            <FileText className="h-8 w-8 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t.empty}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r: any) => {
            const rejected = r.status === "rejected";
            return (
              <div
                key={r.id}
                className={cn(
                  "rounded-2xl border bg-white p-5 shadow-sm transition-all dark:bg-slate-800",
                  rejected
                    ? "border-red-200 dark:border-red-900/50"
                    : "border-slate-200 hover:border-blue-300 hover:shadow-md dark:border-slate-700 dark:hover:border-blue-700"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                        rejected
                          ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"
                      )}
                    >
                      {r.investorName?.[0] || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-white">
                        {r.investorName}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {reqTypeLabel(r.type, isAr, t)} — {formatRelative(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {r.amount && (
                      <p
                        className={cn(
                          "text-lg font-bold tabular-nums",
                          rejected
                            ? "text-slate-400 line-through"
                            : "text-slate-900 dark:text-white"
                        )}
                      >
                        {formatSAR(r.amount)}
                      </p>
                    )}
                    <Link
                      href={`/app/approvals/${r.id}`}
                      className={cn(
                        "flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm transition",
                        rejected
                          ? "bg-slate-500 hover:bg-slate-600"
                          : "bg-blue-600 hover:bg-blue-700"
                      )}
                    >
                      {rejected ? t.view : t.review}
                      <BackIcon className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                {r.note && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/50 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {t.notePrefix}
                    </span>{" "}
                    «{r.note}»
                  </p>
                )}

                {rejected && r.rejectionReason && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <span className="font-semibold">{t.rejectionPrefix}</span>{" "}
                      {r.rejectionReason}
                    </div>
                  </div>
                )}

                {r.status === "executed" && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {t.executedAt}
                    {r.executedAt && ` — ${formatRelative(r.executedAt)}`}
                    {r.bankRef && ` · ${t.bankRef} ${r.bankRef}`}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}