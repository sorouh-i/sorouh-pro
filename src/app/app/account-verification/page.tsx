"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Clock3, CheckCircle2, XCircle, RefreshCw, ArrowRight, ArrowLeft, UserRound, AlertCircle } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    backToInvestors: "العودة إلى المستثمرين",
    title: "طلبات توثيق الحسابات",
    subtitle: "مراجعة طلبات المستثمرين وإدارة حالة التوثيق",
    refresh: "تحديث",
    loading: "جارٍ التحميل...",
    errLoad: "تعذر تحميل الطلبات",
    errExec: "تعذر تنفيذ الإجراء",
    errGeneric: "حدث خطأ",

    kpiPending: "طلبات قيد المراجعة",
    kpiApproved: "حسابات موثّقة",
    kpiRejected: "طلبات مرفوضة",

    requestsTitle: "طلبات المستثمرين",
    filterAll: "جميع الحالات",
    filterPending: "قيد المراجعة",
    filterApproved: "موثّق",
    filterRejected: "مرفوض",
    filterRevoked: "ملغي",

    empty: "لا توجد طلبات في هذه القائمة.",
    requestDate: "تاريخ الطلب:",
    investorNotes: "ملاحظات المستثمر:",
    rejectionReason: "سبب الرفض:",
    revocationReason: "سبب الإلغاء:",

    approveAndVerify: "اعتماد وتوثيق",
    rejectRequest: "رفض الطلب",
    revokeVerification: "إلغاء التوثيق",

    promptReject: "اكتب سبب رفض الطلب:",
    promptRevoke: "اكتب سبب إلغاء التوثيق:",

    statusPending: "قيد المراجعة",
    statusApproved: "موثّق",
    statusRejected: "مرفوض",
    statusRevoked: "ملغي",
  },
  en: {
    backToInvestors: "Back to investors",
    title: "Account verification requests",
    subtitle: "Review investor requests and manage verification status",
    refresh: "Refresh",
    loading: "Loading...",
    errLoad: "Could not load requests",
    errExec: "Could not perform action",
    errGeneric: "Something went wrong",

    kpiPending: "Pending review",
    kpiApproved: "Verified accounts",
    kpiRejected: "Rejected requests",

    requestsTitle: "Investor requests",
    filterAll: "All statuses",
    filterPending: "Pending",
    filterApproved: "Verified",
    filterRejected: "Rejected",
    filterRevoked: "Revoked",

    empty: "No requests in this list.",
    requestDate: "Request date:",
    investorNotes: "Investor notes:",
    rejectionReason: "Rejection reason:",
    revocationReason: "Revocation reason:",

    approveAndVerify: "Approve & verify",
    rejectRequest: "Reject request",
    revokeVerification: "Revoke verification",

    promptReject: "Enter the reason for rejecting the request:",
    promptRevoke: "Enter the reason for revoking verification:",

    statusPending: "Pending",
    statusApproved: "Verified",
    statusRejected: "Rejected",
    statusRevoked: "Revoked",
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

function statusLabel(status: string, t: Dict): string {
  const map: Record<string, string> = {
    pending: t.statusPending,
    approved: t.statusApproved,
    rejected: t.statusRejected,
    revoked: t.statusRevoked,
  };
  return map[status] || status;
}

export default function AccountVerificationManagerPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  async function load() {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/account-verification/manage", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t.errLoad);
      setRequests(json.requests || []);
    } catch (e: any) { setError(e.message || t.errGeneric); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function action(requestId: string, actionName: string) {
    let reason = "";
    if (actionName === "reject" || actionName === "revoke") {
      reason = window.prompt(actionName === "reject" ? t.promptReject : t.promptRevoke)?.trim() || "";
      if (!reason) return;
    }
    setBusyId(requestId); setError("");
    try {
      const res = await fetch("/api/account-verification/manage", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, action: actionName, reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t.errExec);
      await load();
    } catch (e: any) { setError(e.message || t.errGeneric); }
    finally { setBusyId(""); }
  }

  const filtered = requests.filter((r) => filter === "all" || r.status === filter);
  const counts = {
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  };
  const date = (v?: string) => v ? new Date(v).toLocaleString(dateLocale) : "—";

  const kpiItems = [
    { label: t.kpiPending, value: counts.pending, icon: Clock3, color: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400" },
    { label: t.kpiApproved, value: counts.approved, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400" },
    { label: t.kpiRejected, value: counts.rejected, icon: XCircle, color: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400" },
  ];

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8" dir={dir} lang={language}>
      <Link href="/app/investors" className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
        <BackIcon className="h-4 w-4" /> {t.backToInvestors}
      </Link>

      <header className="rounded-3xl bg-gradient-to-l from-slate-900 via-emerald-950 to-emerald-700 p-6 text-white shadow-lg sm:p-8 ltr:bg-gradient-to-r">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/15 p-3">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight">{t.title}</h1>
              <p className="mt-1 text-sm text-white/75">{t.subtitle}</p>
            </div>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium transition hover:bg-white/20 disabled:opacity-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /> {t.refresh}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {kpiItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">{item.label}</span>
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", item.color)}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{item.value}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900 dark:text-white">{t.requestsTitle}</h2>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">{t.filterAll}</option>
            <option value="pending">{t.filterPending}</option>
            <option value="approved">{t.filterApproved}</option>
            <option value="rejected">{t.filterRejected}</option>
            <option value="revoked">{t.filterRevoked}</option>
          </select>
        </div>

        {error && (
          <p className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500 dark:text-slate-400">
            <RefreshCw className="h-4 w-4 animate-spin" /> {t.loading}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">{t.empty}</div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <article
                key={r.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-xl bg-slate-100 p-2 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      <UserRound className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900 dark:text-white">{r.investorName}</h3>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400" dir="ltr">{r.investorEmail}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {t.requestDate} {date(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-xs font-medium",
                      r.status === "pending"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                        : r.status === "approved"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : r.status === "rejected"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                    )}
                  >
                    {statusLabel(r.status, t)}
                  </span>
                </div>

                {r.reason && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
                    <span className="font-medium">{t.investorNotes}</span> {r.reason}
                  </div>
                )}
                {r.reviewReason && (
                  <div className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                    {t.rejectionReason} {r.reviewReason}
                  </div>
                )}
                {r.revocationReason && (
                  <div className="mt-2 text-sm text-orange-600 dark:text-orange-400">
                    {t.revocationReason} {r.revocationReason}
                  </div>
                )}

                {r.status === "pending" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      disabled={busyId === r.id}
                      onClick={() => action(r.id, "approve")}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {t.approveAndVerify}
                    </button>
                    <button
                      disabled={busyId === r.id}
                      onClick={() => action(r.id, "reject")}
                      className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      {t.rejectRequest}
                    </button>
                  </div>
                )}

                {r.status === "approved" && (
                  <button
                    disabled={busyId === r.id}
                    onClick={() => action(r.id, "revoke")}
                    className="mt-4 rounded-lg border border-orange-300 px-4 py-2 text-sm font-medium text-orange-700 transition hover:bg-orange-50 disabled:opacity-50 dark:border-orange-900/50 dark:text-orange-400 dark:hover:bg-orange-950/30"
                  >
                    {t.revokeVerification}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}