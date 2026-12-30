"use client";

import "@/lib/sync-bus";

import Link from "next/link";
import { useState, useMemo } from "react";
import {
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  X,
  Building2,
  CreditCard,
  Search,
  Trash2,
  FileText,
  Landmark,
  Copy,
  CheckCheck,
  ArrowRightLeft,
  ArrowUp,
  ArrowDown,
  Calendar,
  Ban,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { cn } from "@/lib/utils";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import ReceiptUploader from "@/components/portal/ReceiptUploader";

const tabs = [
  { key: "all", labelAr: "الكل", labelEn: "All" },
  { key: "pending", labelAr: "معلقة", labelEn: "Pending" },
  { key: "approved", labelAr: "معتمدة", labelEn: "Approved" },
  { key: "rejected", labelAr: "مرفوضة", labelEn: "Rejected" },
] as const;

function getStatusLabel(status: string, isAr: boolean) {
  if (isAr) {
    if (status === "pending") return "قيد المراجعة";
    if (status === "rejected") return "مرفوض";
    if (status === "approved" || status === "executed") return "تمت الموافقة";
    if (status === "cancelled" || status === "canceled") return "ملغي";
    return status;
  }
  const en: Record<string, string> = {
    pending: "Under review",
    approved: "Approved",
    executed: "Approved",
    rejected: "Rejected",
    cancelled: "Cancelled",
    canceled: "Cancelled",
  };
  return en[status] || status;
}

function getStatusTheme(status: string) {
  if (status === "rejected") {
    return {
      card: "border-slate-300/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] dark:border-slate-700/80 dark:bg-[#0f1b2d] dark:shadow-black/30",
      iconBox:
        "border-[#f7cccc] bg-[#fdecec] text-[#c81e1e] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400",
      badge:
        "border-[#f5c2c2] bg-[#fdecec] text-[#b91c1c] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400",
      amount: "text-[#b91c1c] dark:text-rose-400",
      badgeIcon: <Ban className="h-4 w-4 shrink-0" strokeWidth={2.2} />,
    };
  }

  if (status === "pending") {
    return {
      card: "border-slate-300/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] dark:border-slate-700/80 dark:bg-[#0f1b2d] dark:shadow-black/30",
      iconBox:
        "border-[#c4d7fb] bg-[#e7f0ff] text-[#2f5cc4] dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-400",
      badge:
        "border-[#b9cef8] bg-[#e7f0ff] text-[#2554b0] dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-400",
      amount: "text-[#2f5cc4] dark:text-blue-400",
      badgeIcon: <Clock className="h-4 w-4 shrink-0" strokeWidth={2.2} />,
    };
  }

  if (status === "cancelled" || status === "canceled") {
    return {
      card: "border-slate-300/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] dark:border-slate-700/80 dark:bg-[#0f1b2d] dark:shadow-black/30",
      iconBox:
        "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400",
      badge:
        "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
      amount: "text-slate-500 dark:text-slate-400",
      badgeIcon: <XCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />,
    };
  }

  return {
    card: "border-slate-300/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] dark:border-slate-700/80 dark:bg-[#0f1b2d] dark:shadow-black/30",
    iconBox:
      "border-[#b7e6c9] bg-[#e6f7ed] text-[#15803d] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400",
    badge:
      "border-[#b7e6c9] bg-[#e6f7ed] text-[#15803d] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400",
    amount: "text-[#15803d] dark:text-emerald-400",
    badgeIcon: <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.2} />,
  };
}

function getRequestTypeMeta(type: string, isAr: boolean) {
  if (type === "deposit") {
    return { label: isAr ? "طلب إيداع" : "Deposit request", prefix: "+" };
  }
  if (type === "withdraw") {
    return { label: isAr ? "طلب سحب" : "Withdrawal request", prefix: "-" };
  }
  if (type === "transfer") {
    return { label: isAr ? "طلب تحويل" : "Transfer request", prefix: "-" };
  }
  return { label: isAr ? "طلب" : "Request", prefix: "" };
}

function getCardIcon(type: string, status: string) {
  if (status === "pending") {
    return <Clock className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.1} />;
  }

  if (status === "rejected") {
    if (type === "deposit") {
      return <ArrowUp className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.4} />;
    }
    return <ArrowDown className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.4} />;
  }

  if (type === "deposit") {
    return <ArrowDown className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.4} />;
  }
  if (type === "withdraw") {
    return <ArrowUp className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.4} />;
  }
  return <ArrowRightLeft className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.2} />;
}

export default function RequestsPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";

  const { data, loading, lastSync, reload } = useLiveData<any>(
    "/api/portal/data",
    15000
  );

  const { format: formatCurrency } = useCurrency();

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

  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [rejectionModal, setRejectionModal] = useState<any>(null);
  const [deleteModal, setDeleteModal] = useState<any>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const requests = data?.requests || [];

  const filtered = useMemo(() => {
    const list = requests.filter((r: any) => {
      if (tab === "pending" && r.status !== "pending") return false;
      if (
        tab === "approved" &&
        !["approved", "executed"].includes(r.status)
      ) {
        return false;
      }
      if (tab === "rejected" && r.status !== "rejected") return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.id?.toLowerCase().includes(q) ||
          (r.note || "").toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a: any, b: any) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return tb - ta;
    });
  }, [requests, tab, query]);

  const counts = {
    all: requests.length,
    pending: requests.filter((r: any) => r.status === "pending").length,
    approved: requests.filter((r: any) =>
      ["approved", "executed"].includes(r.status)
    ).length,
    rejected: requests.filter((r: any) => r.status === "rejected").length,
  };

  async function cancelRequest(id: string) {
    if (
      !confirm(
        isAr
          ? "هل أنت متأكد من إلغاء هذا الطلب؟"
          : "Are you sure you want to cancel this request?"
      )
    )
      return;

    setCancelling(id);
    try {
      const res = await fetch("/api/requests/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        await reload();
      } else {
        alert(isAr ? "فشل الإلغاء" : "Cancellation failed");
      }
    } catch {
      alert(
        isAr
          ? "تعذر الاتصال بالخادم. حاول مرة أخرى."
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setCancelling(null);
    }
  }

  async function deleteRequest(id: string) {
    setDeleting(id);
    try {
      const res = await fetch(`/api/requests/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDeleteModal(null);
        await reload();
      } else {
        alert(isAr ? "فشل الحذف" : "Deletion failed");
      }
    } catch {
      alert(
        isAr
          ? "تعذر الاتصال بالخادم. حاول مرة أخرى."
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setDeleting(null);
    }
  }

  function copyText(text: string, field: string) {
    if (!text) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 1500);
      })
      .catch(() => {
        alert(
          isAr
            ? "تعذر النسخ. يمكنك تحديد النص ونسخه يدوياً."
            : "Unable to copy. You can select the text and copy it manually."
        );
      });
  }

  function formatCardDate(dateInput: any) {
    const d = new Date(dateInput || Date.now());
    if (Number.isNaN(d.getTime())) return "";
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    const period = d.getHours() >= 12 ? (isAr ? "م" : "PM") : isAr ? "ص" : "AM";
    return `${yyyy}/${mm}/${dd} ${hh}:${min} ${period}`;
  }

  function formatDecisionDate(dateInput: any, isArLang: boolean) {
    if (!dateInput) return "—";
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return "—";
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hours24 = d.getHours();
    const hours12 = hours24 % 12 || 12;
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const period = hours24 >= 12 ? (isArLang ? "م" : "PM") : isArLang ? "ص" : "AM";
    return isArLang
      ? `${dd}/${mm}/${yyyy}، ${hours12}:${minutes} ${period}`
      : `${mm}/${dd}/${yyyy}, ${hours12}:${minutes} ${period}`;
  }

  if (loading || !data) {
    return (
      <div className="flex h-64 items-center justify-center bg-slate-50 dark:bg-[#07111f]">
        <Loader2 className="h-8 w-8 animate-spin text-brand-400" />
      </div>
    );
  }

  if (data.error === "suspended") {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        className="rounded-2xl border border-danger/30 bg-danger/10 p-8 text-center"
      >
        <p className="font-semibold text-danger">
          {isAr ? "حسابك معلّق" : "Your account is suspended"}
        </p>
        <p className="mt-2 text-sm text-ink-secondary">{data.reason}</p>
      </div>
    );
  }

  const investorName = data.investor?.name || (isAr ? "مستثمر" : "Investor");

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="sorouh-investor-page sorouh-requests-page min-h-screen bg-slate-50 pb-24 text-slate-900 dark:bg-[#07111f] dark:text-slate-100"
    >
      <div className="relative mx-auto max-w-5xl space-y-5 px-4 pt-4">
        {/* Header */}
        <div className="flex flex-nowrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-gold-500/20 bg-gold-500/10 text-gold-500 sm:h-11 sm:w-11">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                {isAr ? "العمليات" : "Transactions"}
              </h1>
              <p className="truncate text-[11px] leading-4 text-slate-500 dark:text-slate-400 sm:text-sm">
                {isAr
                  ? "إدارة ومتابعة طلبات الإيداع والسحب."
                  : "Manage and track your deposit and withdrawal requests."}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-row items-center gap-1.5 sm:gap-2">
            <LiveSyncIndicator lastSync={lastSync} />
            <Link href="/portal/requests/new">
              <Button className="h-10 whitespace-nowrap rounded-2xl bg-gold-400 px-3 text-xs font-bold text-on-gold hover:bg-gold-500 sm:h-11 sm:px-4 sm:text-sm">
                <Plus className="h-4 w-4" />
                {isAr ? "طلب جديد" : "New request"}
              </Button>
            </Link>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr ? "ابحث برقم الطلب..." : "Search by request ID..."
            }
            className="w-full rounded-2xl border border-slate-300 bg-white py-3 ps-10 pe-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500/60 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-[#0f1b2d] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        {/* Tabs */}
        <div className="sorouh-requests-tabs grid w-full grid-cols-4 gap-1.5 rounded-2xl border border-slate-300 bg-white p-1.5 dark:border-slate-700 dark:bg-[#0f1b2d]">
          {tabs.map((t) => {
            const active = tab === t.key;
            const count = counts[t.key as keyof typeof counts];
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "flex w-full items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition",
                  active
                    ? "bg-brand-500/15 text-brand-600 dark:bg-brand-500/20 dark:text-brand-300"
                    : "bg-transparent text-slate-500 hover:bg-slate-100/80 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800/60"
                )}
              >
                <span className="whitespace-nowrap">
                  {isAr ? t.labelAr : t.labelEn}
                </span>
                <span
                  className={cn(
                    "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[10px]",
                    active
                      ? "bg-brand-500 text-on-brand"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* List */}
        {filtered.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0f1b2d]">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
              <FileText className="h-10 w-10 text-slate-400" />
            </div>
            <h3 className="mb-2 text-lg font-bold text-slate-900 dark:text-white">
              {isAr ? "لا توجد عمليات" : "No transactions yet"}
            </h3>
            <p className="mb-6 max-w-xs text-sm text-slate-500 dark:text-slate-400">
              {isAr
                ? "لم تقم بأي عمليات في هذا التصنيف حتى الآن. يمكنك بدء طلب إيداع أو سحب الآن."
                : "You have no transactions in this category yet. You can submit a deposit or withdrawal request now."}
            </p>
            <Link href="/portal/requests/new">
              <Button className="h-11 rounded-xl bg-brand-500 px-6 text-on-brand shadow-lg shadow-brand-500/20 hover:bg-brand-600">
                <Plus className="me-2 h-4 w-4" />
                {isAr ? "إنشاء طلب جديد" : "Create a new request"}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filtered.map((r: any) => {
              const isRejected = r.status === "rejected";
              const isPending = r.status === "pending";
              const isExecuted = r.status === "executed";
              const isApproved = r.status === "approved";
              const isDeposit = r.type === "deposit";
              const meta = getRequestTypeMeta(r.type, isAr);
              const theme = getStatusTheme(r.status);

              const instructions = r.depositInstructions || {};
              const details = r.details || {};

              const isPlatformDeposit = Boolean(
                instructions.destinationType === "platform" ||
                  details.destinationType === "platform" ||
                  details.destinationWalletAddress ||
                  details.walletAddress
              );

              const isManualBankDeposit = Boolean(
                instructions.destinationType === "manual" ||
                  details.destinationType === "manual"
              );

              const receiverBankName = String(
                instructions.destinationName ||
                  (isManualBankDeposit ? "" : details.destinationName) ||
                  ""
              ).trim();

              const receiverAccountHolder = String(
                instructions.destinationAccountHolder ||
                  (isManualBankDeposit ? "" : details.destinationAccountHolder) ||
                  ""
              ).trim();

              const receiverIban = String(
                instructions.iban ||
                  (isManualBankDeposit
                    ? ""
                    : details.destinationIban || details.iban) ||
                  ""
              )
                .replace(/\s+/g, "")
                .toUpperCase();

              const receiverAccountNumber = String(
                instructions.bankAccountNumber || ""
              ).trim();

              const receiverSwift = String(instructions.swiftCode || "").trim();

              const hasBankReceiverDetails = Boolean(
                receiverBankName ||
                  receiverAccountHolder ||
                  receiverIban ||
                  receiverAccountNumber ||
                  receiverSwift
              );

              const hasPlatformReceiverDetails = Boolean(
                isPlatformDeposit &&
                  (instructions.walletAddress ||
                    details.destinationWalletAddress ||
                    details.walletAddress ||
                    instructions.platformUrl)
              );

              const hasDepositInstructions = Boolean(
                isDeposit &&
                  (isApproved || isExecuted) &&
                  (isPlatformDeposit
                    ? hasPlatformReceiverDetails
                    : hasBankReceiverDetails)
              );

              const noteParts = (r.note || "").split("|");
              const bank =
                noteParts
                  .find((p: string) => p.includes("بنك"))
                  ?.replace("بنك:", "")
                  .trim() || "—";
              const iban =
                noteParts
                  .find((p: string) => p.includes("آيبان"))
                  ?.replace("آيبان:", "")
                  .trim() || "";
              const wallet =
                noteParts
                  .find((p: string) => p.includes("محفظة"))
                  ?.replace("محفظة:", "")
                  .trim() || "";

              const createdDate = new Date(r.createdAt || Date.now());
              const validDate = !Number.isNaN(createdDate.getTime());
              const datePart = validDate
                ? `${createdDate.getFullYear()}/${String(
                    createdDate.getMonth() + 1
                  ).padStart(2, "0")}/${String(createdDate.getDate()).padStart(
                    2,
                    "0"
                  )}`
                : "";

              const shortId = String(r.id || "")
                .split("-")
                .pop()!
                .toUpperCase()
                .slice(0, 4);

              const reqNum = `REQ-${datePart.replace(/\//g, "")}-${shortId}`;

              const decidedDate = r.decidedAt ? new Date(r.decidedAt) : null;
              const decisionRef =
                decidedDate && !Number.isNaN(decidedDate.getTime())
                  ? `DEC-${decidedDate
                      .toISOString()
                      .slice(0, 10)
                      .replace(/-/g, "")}-${shortId}`
                  : "—";

              const expanded = expandedId === r.id;
              const formattedDate = formatCardDate(r.createdAt);

              return (
                <div
                  key={r.id}
                  className={cn(
                    "overflow-hidden rounded-[22px] border transition-all duration-200",
                    theme.card
                  )}
                >
                  {/* Compact Card - مطابق للصور حرفيًا */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setExpandedId(expanded ? null : r.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setExpandedId(expanded ? null : r.id);
                      }
                    }}
                    className="flex cursor-pointer items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-5 sm:py-5"
                  >
                    {/* القسم الأيمن (في RTL): أيقونة + عنوان + مبلغ */}
                    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                      <div
                        className={cn(
                          "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border sm:h-16 sm:w-16",
                          theme.iconBox
                        )}
                      >
                        {getCardIcon(r.type, r.status)}
                      </div>

                      <div className="min-w-0 flex-1 text-start">
                        <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                          {meta.label}
                        </h3>

                        <div
                          className={cn(
                            "mt-1 truncate text-xl font-black tabular-nums tracking-tight sm:text-2xl",
                            theme.amount
                          )}
                        >
                          {meta.prefix}
                          {money(r.amount)}
                        </div>
                      </div>
                    </div>

                    {/* الفاصل العمودي مثل الصور */}
                    <div className="h-12 w-px shrink-0 bg-slate-200 dark:bg-slate-700 sm:h-14" />

                    {/* القسم الأيسر (في RTL): الشارة + التاريخ + السهم */}
                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                      <div className="flex flex-col items-start gap-2">
                        {isRejected ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRejectionModal(r);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold transition hover:brightness-95 sm:px-3.5 sm:py-1.5 sm:text-sm",
                              theme.badge
                            )}
                          >
                            {theme.badgeIcon}
                            <span>{getStatusLabel(r.status, isAr)}</span>
                          </button>
                        ) : (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold sm:px-3.5 sm:py-1.5 sm:text-sm",
                              theme.badge
                            )}
                          >
                            {theme.badgeIcon}
                            <span>{getStatusLabel(r.status, isAr)}</span>
                          </span>
                        )}

                        {formattedDate && (
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-300 sm:text-xs">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-400" />
                            <span>{formattedDate}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex h-8 w-5 shrink-0 items-center justify-center text-slate-700 dark:text-slate-300">
                        {isAr ? (
                          <ChevronLeft
                            className={cn(
                              "h-5 w-5 transition-transform",
                              expanded && "-rotate-90"
                            )}
                            strokeWidth={2.4}
                          />
                        ) : (
                          <ChevronRight
                            className={cn(
                              "h-5 w-5 transition-transform",
                              expanded && "rotate-90"
                            )}
                            strokeWidth={2.4}
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded details */}
                  {expanded && (
                    <div className="space-y-3 border-t border-slate-200 bg-slate-50/80 p-4 text-sm dark:border-slate-700 dark:bg-[#0b1526] sm:p-5">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <DetailRow
                          label={isAr ? "مرجع القرار" : "Decision reference"}
                          value={decisionRef}
                          mono
                        />
                        <DetailRow
                          label={isAr ? "رقم الطلب" : "Request ID"}
                          value={reqNum}
                          mono
                        />
                        <DetailRow
                          label={isAr ? "العميل" : "Client"}
                          value={investorName}
                        />
                        <DetailRow
                          label={isAr ? "المبلغ" : "Amount"}
                          value={`${meta.prefix}${money(r.amount)}`}
                          valueClassName={cn("font-extrabold", theme.amount)}
                        />
                      </div>

                      {bank !== "—" && (
                        <DetailRow
                          label={
                            isManualBankDeposit
                              ? isAr
                                ? "بنك الإرسال"
                                : "Sending bank"
                              : isAr
                                ? "البنك / المحفظة"
                                : "Bank / Wallet"
                          }
                          value={bank}
                          icon={<Building2 className="h-3.5 w-3.5" />}
                        />
                      )}

                      {(iban || wallet) && (
                        <DetailRow
                          label={
                            iban
                              ? isAr
                                ? "آيبان الإرسال"
                                : "Sending IBAN"
                              : isAr
                                ? "المحفظة"
                                : "Wallet"
                          }
                          value={iban || wallet}
                          mono
                          dir="ltr"
                          icon={<CreditCard className="h-3.5 w-3.5" />}
                        />
                      )}

                      {hasDepositInstructions && (
                        <div className="space-y-3 rounded-2xl border border-brand-400/20 bg-brand-500/[0.04] p-4">
                          <div className="flex items-start gap-2.5">
                            <div className="shrink-0 rounded-xl bg-brand-500/10 p-2">
                              {isPlatformDeposit ? (
                                <CreditCard className="h-5 w-5 text-brand-500 dark:text-brand-400" />
                              ) : (
                                <Landmark className="h-5 w-5 text-brand-500 dark:text-brand-400" />
                              )}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-bold text-brand-600 dark:text-brand-300">
                                {isPlatformDeposit
                                  ? isAr
                                    ? "بيانات منصة الاستقبال"
                                    : "Destination platform details"
                                  : isAr
                                    ? "بيانات الحساب البنكي للتحويل"
                                    : "Bank account details for transfer"}
                              </h3>
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {isPlatformDeposit
                                  ? isAr
                                    ? "استخدم بيانات المنصة الموضحة أدناه لإتمام التحويل."
                                    : "Use the platform details shown below to complete the transfer."
                                  : isAr
                                    ? "حوّل المبلغ إلى حساب الاستقبال الموضح أدناه."
                                    : "Transfer the amount to the receiving account shown below."}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {!isPlatformDeposit && (
                              <>
                                {receiverBankName && (
                                  <CopyRow
                                    isAr={isAr}
                                    label={isAr ? "البنك المستلم" : "Receiving bank"}
                                    value={receiverBankName}
                                    field={`bank-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                  />
                                )}
                                {receiverAccountHolder && (
                                  <CopyRow
                                    isAr={isAr}
                                    label={isAr ? "صاحب الحساب" : "Account holder"}
                                    value={receiverAccountHolder}
                                    field={`holder-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                  />
                                )}
                                {receiverIban && (
                                  <CopyRow
                                    isAr={isAr}
                                    label="IBAN"
                                    value={receiverIban}
                                    field={`iban-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                    mono
                                  />
                                )}
                                {receiverAccountNumber && (
                                  <CopyRow
                                    isAr={isAr}
                                    label={isAr ? "رقم الحساب" : "Account number"}
                                    value={receiverAccountNumber}
                                    field={`account-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                    mono
                                  />
                                )}
                                {receiverSwift && (
                                  <CopyRow
                                    isAr={isAr}
                                    label="SWIFT"
                                    value={receiverSwift}
                                    field={`swift-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                    mono
                                  />
                                )}
                              </>
                            )}

                            {isPlatformDeposit && (
                              <>
                                {(details.destinationPlatformName ||
                                  instructions.destinationPlatformName ||
                                  instructions.destinationName) && (
                                  <CopyRow
                                    isAr={isAr}
                                    label={
                                      isAr ? "منصة الاستقبال" : "Destination platform"
                                    }
                                    value={
                                      details.destinationPlatformName ||
                                      instructions.destinationPlatformName ||
                                      instructions.destinationName
                                    }
                                    field={`platform-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                  />
                                )}
                                {(details.currency || instructions.currency) && (
                                  <CopyRow
                                    isAr={isAr}
                                    label={isAr ? "العملة" : "Currency"}
                                    value={details.currency || instructions.currency}
                                    field={`currency-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                  />
                                )}
                                {(details.network || instructions.network) && (
                                  <CopyRow
                                    isAr={isAr}
                                    label={isAr ? "الشبكة" : "Network"}
                                    value={details.network || instructions.network}
                                    field={`network-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                  />
                                )}
                                {(instructions.walletAddress ||
                                  details.destinationWalletAddress ||
                                  details.walletAddress) && (
                                  <CopyRow
                                    isAr={isAr}
                                    label={isAr ? "عنوان المحفظة" : "Wallet address"}
                                    value={
                                      instructions.walletAddress ||
                                      details.destinationWalletAddress ||
                                      details.walletAddress
                                    }
                                    field={`wallet-${r.id}`}
                                    copiedField={copiedField}
                                    onCopy={copyText}
                                    mono
                                  />
                                )}
                                {instructions.platformUrl && (
                                  <>
                                    <CopyRow
                                      isAr={isAr}
                                      label={isAr ? "رابط المنصة" : "Platform URL"}
                                      value={instructions.platformUrl}
                                      field={`platform-url-${r.id}`}
                                      copiedField={copiedField}
                                      onCopy={copyText}
                                      mono
                                    />
                                    <a
                                      href={instructions.platformUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex text-xs font-semibold text-info underline"
                                    >
                                      {isAr
                                        ? "فتح منصة الاستقبال"
                                        : "Open destination platform"}
                                    </a>
                                  </>
                                )}
                              </>
                            )}
                          </div>

                          <ReceiptUploader
                            requestId={r.id}
                            existingReceipt={r.receipt}
                          />

                          {isExecuted && (
                            <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-xs font-medium text-success">
                              <CheckCircle2 className="h-4 w-4" />
                              {isAr
                                ? "تم استلام إيداعك — شكراً لك."
                                : "Your deposit has been received — thank you."}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                        {isPending && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelRequest(r.id);
                            }}
                            disabled={cancelling === r.id}
                            className="border-warning/20 bg-transparent text-warning hover:bg-warning/10"
                          >
                            {cancelling === r.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <X className="h-4 w-4" />
                            )}
                            {isAr ? "إلغاء" : "Cancel"}
                          </Button>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteModal(r);
                          }}
                          disabled={deleting === r.id}
                          className="border-danger/20 bg-transparent text-danger hover:bg-danger/10"
                        >
                          <Trash2 className="h-4 w-4" />
                          {isAr ? "حذف" : "Delete"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rejection Modal */}
      {rejectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0f1b2d]">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-700">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="mt-0.5 shrink-0 rounded-full bg-rose-100 p-2 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-slate-900 dark:text-white">
                    {isAr ? "تفاصيل رفض الطلب" : "Request rejection details"}
                  </h2>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span
                      dir="ltr"
                      className="block max-w-[200px] truncate font-mono text-[11px] text-slate-500 dark:text-slate-400 sm:max-w-[320px]"
                      title={rejectionModal.id}
                    >
                      {rejectionModal.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(rejectionModal.id, "rejection-id")}
                      className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                      aria-label={isAr ? "نسخ رقم الطلب" : "Copy request ID"}
                    >
                      {copiedField === "rejection-id" ? (
                        <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRejectionModal(null)}
                aria-label={isAr ? "إغلاق" : "Close"}
                className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-4 p-5">
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAr ? "سبب الرفض" : "Rejection reason"}
                </p>
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
                  <p className="whitespace-pre-wrap text-sm font-bold leading-6 text-rose-700 dark:text-rose-400">
                    {rejectionModal.rejectionReason ||
                      (isAr ? "لم يُذكر سبب محدد" : "No specific reason provided")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isAr ? "تاريخ القرار" : "Decision date"}
                  </p>
                  <p className="mt-1 font-medium tabular-nums text-slate-900 dark:text-white">
                    {formatDecisionDate(rejectionModal.decidedAt, isAr)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isAr ? "المبلغ المطلوب" : "Requested amount"}
                  </p>
                  <p className="mt-1 font-semibold tabular-nums text-slate-900 dark:text-white">
                    {money(rejectionModal.amount || 0)}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isAr ? "مقدم الطلب" : "Applicant"}
                  </p>
                  <p className="mt-1 font-medium text-slate-900 dark:text-white">
                    {investorName}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
                <p className="flex items-start gap-2 text-xs leading-5 text-amber-800 dark:text-amber-300">
                  <span className="mt-0.5 shrink-0" aria-hidden="true">
                    💡
                  </span>
                  <span>
                    {isAr ? (
                      <>
                        <strong>ملاحظة:</strong> يمكنك تصحيح البيانات وتقديم طلب
                        جديد، أو التواصل مع الدعم عبر صفحة الرسائل.
                      </>
                    ) : (
                      <>
                        <strong>Note:</strong> You can correct the details and
                        submit a new request, or contact support via the messages
                        page.
                      </>
                    )}
                  </span>
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-start gap-2 border-t border-slate-200 p-4 dark:border-slate-700">
              <Link
                href="/portal/messages"
                onClick={() => setRejectionModal(null)}
              >
                <Button className="rounded-xl bg-brand-500 text-on-brand shadow-sm hover:bg-brand-600">
                  {isAr ? "تواصل مع الدعم" : "Contact support"}
                </Button>
              </Link>
              <Button
                variant="outline"
                onClick={() => setRejectionModal(null)}
                className="rounded-xl"
              >
                {isAr ? "إغلاق" : "Close"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0f1b2d]">
            <div className="p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 p-3 dark:bg-rose-500/15">
                <Trash2 className="h-6 w-6 text-rose-600 dark:text-rose-400" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                {isAr ? "حذف الطلب نهائياً؟" : "Delete request permanently?"}
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {isAr ? (
                  <>
                    سيتم حذف الطلب{" "}
                    <strong className="font-mono">{deleteModal.id}</strong> ولا
                    يمكن التراجع. سيُحفظ أثر الحذف في سجل التدقيق.
                  </>
                ) : (
                  <>
                    Request{" "}
                    <strong className="font-mono">{deleteModal.id}</strong> will
                    be deleted and cannot be undone. A record of the deletion
                    will be kept in the audit log.
                  </>
                )}
              </p>
            </div>
            <div className="flex gap-2 border-t border-slate-200 p-4 dark:border-slate-700">
              <Button
                variant="outline"
                onClick={() => setDeleteModal(null)}
                disabled={!!deleting}
                className="flex-1"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                onClick={() => deleteRequest(deleteModal.id)}
                disabled={!!deleting}
                className="flex-1 bg-rose-600 text-white hover:bg-rose-700"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isAr ? "جارٍ الحذف..." : "Deleting..."}
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    {isAr ? "نعم، احذف" : "Yes, delete"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono,
  dir,
  icon,
  valueClassName,
}: {
  label: string;
  value: string;
  mono?: boolean;
  dir?: "ltr" | "rtl";
  icon?: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-[#0f1b2d]">
      <span className="shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <span
        className={cn(
          "flex min-w-0 items-center gap-1 truncate text-xs font-semibold text-slate-900 dark:text-white",
          mono && "font-mono",
          valueClassName
        )}
        dir={dir}
        title={value}
      >
        {icon}
        {value || "—"}
      </span>
    </div>
  );
}

function CopyRow({
  label,
  value,
  field,
  copiedField,
  onCopy,
  mono,
  isAr,
}: {
  label: string;
  value: string;
  field: string;
  copiedField: string | null;
  onCopy: (text: string, field: string) => void;
  mono?: boolean;
  isAr: boolean;
}) {
  const copied = copiedField === field;
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-brand-400/20 bg-white px-3 py-2 dark:bg-[#0f1b2d]">
      <span className="shrink-0 text-[11px] font-medium text-brand-600 dark:text-brand-300">
        {label}
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn(
            "truncate text-sm font-semibold text-slate-900 dark:text-white",
            mono && "font-mono"
          )}
          dir={mono ? "ltr" : undefined}
          title={value}
        >
          {value || "—"}
        </span>
        <button
          type="button"
          onClick={() => onCopy(value, field)}
          className="shrink-0 rounded p-1 text-brand-600 transition hover:bg-brand-500/10 dark:text-brand-400"
          aria-label={isAr ? `نسخ ${label}` : `Copy ${label}`}
          disabled={!value}
        >
          {copied ? (
            <CheckCheck className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
