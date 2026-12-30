"use client";

import "@/lib/sync-bus";

import { VerifiedBadge } from "@/components/ui/verified-badge";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search, Check, X, Archive, UserPlus, Mail,
  Loader2, Users, ArchiveRestore, Download, Building2, Wallet,
  Trash2, AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { investorStatusLabel, type InvestorStatus } from "@/lib/demo-data";
import { StatusPill } from "@/components/ui/status-pill";
import { SkeletonTable } from "@/components/ui/skeleton";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const tabs = [
  { key: "investors", labelAr: "المستثمرون", labelEn: "Investors", icon: Users },
  { key: "pending", labelAr: "طلبات الانضمام", labelEn: "Join requests", icon: UserPlus },
  { key: "archived", labelAr: "الأرشيف", labelEn: "Archive", icon: Archive },
] as const;

type DeleteTarget = { id: string; name: string };

function statusText(status: string, isAr: boolean) {
  if (isAr) {
    return (
      investorStatusLabel[status as keyof typeof investorStatusLabel] || status
    );
  }
  const map: Record<string, string> = {
    active: "Active",
    suspended: "Suspended",
    pending: "Pending",
    archived: "Archived",
  };
  return map[status] || status;
}

export function InvestorsClient({
  canCreateInvestor,
  canDeleteInvestor = false,
}: {
  canCreateInvestor: boolean;
  canDeleteInvestor?: boolean;
}) {
  const router = useRouter();
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const [investors, setInvestors] = useState<any[]>([]);
  const [archived, setArchived] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("investors");
  const [query, setQuery] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  // === حالة حذف المستثمر ===
  const [deletePickerOpen, setDeletePickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteTyped, setDeleteTyped] = useState("");
  const [deleteForce, setDeleteForce] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [newInvestor, setNewInvestor] = useState({
    name: "", email: "", phone: "",
    paymentMethod: "bank" as "bank" | "crypto",
    bankName: "", bankAccountHolder: "", bankAccount: "", iban: "", swiftCode: "",
    cryptoAsset: "USDT", cryptoAssetCustom: "", cryptoNetwork: "TRC20", cryptoNetworkCustom: "", walletAddress: "", walletMemo: "",
    initialCapital: "0", profits: "0",
    joinDate: new Date().toISOString().slice(0, 10),
    duration: "monthly", currency: "SAR"
  });

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const durationLabel = (d: string) => {
    if (d === "daily") return isAr ? "يومية" : "Daily";
    if (d === "weekly") return isAr ? "أسبوعية" : "Weekly";
    return isAr ? "شهرية" : "Monthly";
  };

  const kycLabel = (k: string) => {
    if (k === "verified") return isAr ? "موثّق" : "Verified";
    if (k === "pending") return isAr ? "بانتظار" : "Pending";
    return isAr ? "غير مطلوب" : "Not required";
  };

  async function createInvestor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newInvestor.name.trim()) {
      flash(isAr ? "أدخل اسم المستثمر" : "Enter the investor name");
      return;
    }
    const capital = Number(newInvestor.initialCapital || 0);
    const profits = Number(newInvestor.profits || 0);
    if (!Number.isFinite(capital) || capital < 0 || Math.round(capital * 100) !== capital * 100) {
      flash(isAr ? "مبلغ الاشتراك غير صالح" : "Invalid subscription amount");
      return;
    }
    if (!Number.isFinite(profits) || profits < 0 || Math.round(profits * 100) !== profits * 100) {
      flash(isAr ? "قيمة الأرباح غير صالحة" : "Invalid profits value");
      return;
    }

    if (newInvestor.paymentMethod === "bank") {
      if (!newInvestor.bankName.trim() || !newInvestor.bankAccountHolder.trim() || !newInvestor.bankAccount.trim()) {
        flash(
          isAr
            ? "أكمل اسم البنك واسم صاحب الحساب ورقم الحساب"
            : "Complete bank name, account holder, and account number"
        );
        return;
      }
    } else if (
      !newInvestor.cryptoAsset ||
      (newInvestor.cryptoAsset === "OTHER" && !newInvestor.cryptoAssetCustom.trim()) ||
      !newInvestor.cryptoNetwork ||
      (newInvestor.cryptoNetwork === "OTHER" && !newInvestor.cryptoNetworkCustom.trim()) ||
      !newInvestor.walletAddress.trim()
    ) {
      flash(
        isAr
          ? "أكمل العملة الرقمية والشبكة وعنوان المحفظة"
          : "Complete the crypto asset, network, and wallet address"
      );
      return;
    }

    const paymentDetails = newInvestor.paymentMethod === "bank"
      ? {
          type: "bank",
          bankName: newInvestor.bankName.trim(),
          accountHolder: newInvestor.bankAccountHolder.trim(),
          accountNumber: newInvestor.bankAccount.trim(),
          iban: newInvestor.iban.trim(),
          swiftCode: newInvestor.swiftCode.trim(),
        }
      : {
          type: "crypto",
          asset: newInvestor.cryptoAsset === "OTHER" ? newInvestor.cryptoAssetCustom.trim() : newInvestor.cryptoAsset,
          assetCode: newInvestor.cryptoAsset,
          network: newInvestor.cryptoNetwork === "OTHER" ? newInvestor.cryptoNetworkCustom.trim() : newInvestor.cryptoNetwork,
          networkCode: newInvestor.cryptoNetwork,
          walletAddress: newInvestor.walletAddress.trim(),
          memo: newInvestor.walletMemo.trim(),
        };

    setCreateLoading(true);
    try {
      const response = await fetch("/api/investors", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newInvestor.name.trim(),
          email: newInvestor.email.trim(),
          phone: newInvestor.phone.trim(),
          paymentMethod: newInvestor.paymentMethod,
          paymentDetails,
          bankAccount: newInvestor.paymentMethod === "bank" ? newInvestor.bankAccount.trim() : "",
          initialCapital: capital,
          profits,
          joinDate: newInvestor.joinDate,
          duration: newInvestor.duration,
          currency: newInvestor.currency,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          result.error ||
            (isAr ? "تعذر إنشاء المستثمر" : "Failed to create investor")
        );
      setCreateOpen(false);
      setNewInvestor({
        name: "", email: "", phone: "",
        paymentMethod: "bank",
        bankName: "", bankAccountHolder: "", bankAccount: "", iban: "", swiftCode: "",
        cryptoAsset: "USDT", cryptoAssetCustom: "", cryptoNetwork: "TRC20", cryptoNetworkCustom: "", walletAddress: "", walletMemo: "",
        initialCapital: "0", profits: "0",
        joinDate: new Date().toISOString().slice(0, 10), duration: "monthly", currency: "SAR",
      });
      setTab("investors");
      await loadData();
      flash(
        isAr
          ? "تم إنشاء المستثمر واعتماده فوراً."
          : "Investor created and approved immediately."
      );
    } catch (error) {
      flash(
        error instanceof Error
          ? error.message
          : isAr
            ? "تعذر إنشاء المستثمر"
            : "Failed to create investor"
      );
    } finally { setCreateLoading(false); }
  }

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/investors", { cache: "no-store" });
      const data = await res.json();
      setInvestors(data.investors || []);
      setArchived(data.archivedInvestors || []);
      setPending(data.pendingSignups || []);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function exportCSV(list: any[], filename: string) {
    if (list.length === 0) {
      flash(isAr ? "لا توجد بيانات للتصدير" : "No data to export");
      return;
    }

    const header = isAr
      ? [
          "الاسم", "البريد الإلكتروني", "الجوال", "بيانات وسيلة الدفع",
          "الحالة", "مبلغ الاشتراك", "العملة", "الرصيد", "إجمالي الأرباح",
          "مدة الاشتراك", "حالة KYC", "تاريخ الانضمام", "آخر نشاط", "مؤرشف",
        ]
      : [
          "Name", "Email", "Phone", "Payment method details",
          "Status", "Subscription amount", "Currency", "Balance", "Total profits",
          "Duration", "KYC status", "Join date", "Last activity", "Archived",
        ];

    const rows = list.map((i) => [
      i.name || "", i.email || "", i.phone || "",
      i.paymentMethod === "crypto"
        ? (i.paymentDetails?.walletAddress || i.walletAddress || "")
        : (i.bankAccount || i.paymentDetails?.accountNumber || ""),
      statusText(i.status, isAr),
      i.capital || 0, i.currency || "SAR", i.balance || 0, i.totalProfits || 0,
      durationLabel(i.duration || "monthly"),
      kycLabel(i.kycStatus || "not_required"),
      i.joinedAt || "", i.lastActivity || "",
      i.archived ? (isAr ? "نعم" : "Yes") : (isAr ? "لا" : "No"),
    ]);

    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flash(
      isAr ? `تم تصدير ${list.length} سجل` : `Exported ${list.length} record(s)`
    );
  }

  async function approve(id: string, name: string) {
    const input = prompt(
      isAr
        ? `إضافة "${name}" كمستثمر.\n\nأدخل رأس المال الافتتاحي — أو اترك 0 ثم أضفه لاحقاً:`
        : `Add "${name}" as investor.\n\nEnter initial capital — or leave 0 and add later:`,
      "0"
    );
    if (input === null) return;
    const capital = Math.max(0, Number(input) || 0);

    setActionLoading(id);
    const response = await fetch("/api/investors/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, initialCapital: capital }),
    });
    const result = await response.json().catch(() => ({}));
    setActionLoading(null);
    if (!response.ok) {
      flash(
        result.error ||
          (isAr ? "تعذر تفعيل الحساب" : "Failed to activate account")
      );
      return;
    }
    await loadData();
    flash(
      isAr ? `تم تفعيل حساب ${name}` : `Account ${name} activated`
    );
  }

  async function reject(id: string, name: string) {
    if (
      !confirm(
        isAr
          ? `رفض طلب انضمام "${name}"؟`
          : `Reject join request from "${name}"?`
      )
    )
      return;
    setActionLoading(id);
    const response = await fetch("/api/investors/reject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const result = await response.json().catch(() => ({}));
    setActionLoading(null);
    if (!response.ok) {
      flash(
        result.error ||
          (isAr ? "تعذر رفض الطلب" : "Failed to reject request")
      );
      return;
    }
    await loadData();
    flash(isAr ? `تم رفض طلب ${name}` : `Request from ${name} rejected`);
  }

  async function archiveInvestor(id: string, name: string) {
    if (!confirm(isAr ? `أرشفة "${name}"؟` : `Archive "${name}"?`)) return;
    setActionLoading(id);
    const response = await fetch(`/api/investors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: true }),
    });
    const result = await response.json().catch(() => ({}));
    setActionLoading(null);
    if (!response.ok) {
      flash(
        result.error ||
          (isAr ? "تعذرت أرشفة المستثمر" : "Failed to archive investor")
      );
      return;
    }
    await loadData();
    flash(isAr ? `تم أرشفة ${name}` : `${name} archived`);
  }

  async function restoreInvestor(id: string, name: string) {
    setActionLoading(id);
    const response = await fetch(`/api/investors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: false }),
    });
    const result = await response.json().catch(() => ({}));
    setActionLoading(null);
    if (!response.ok) {
      flash(
        result.error ||
          (isAr ? "تعذرت استعادة المستثمر" : "Failed to restore investor")
      );
      return;
    }
    await loadData();
    flash(isAr ? `تم استعادة ${name}` : `${name} restored`);
  }

  // === الحذف النهائي ===
  function openDeleteConfirm(id: string, name: string) {
    setDeletePickerOpen(false);
    setDeleteTarget({ id, name });
    setDeleteTyped("");
    setDeleteForce(false);
    setDeleteError(null);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    if (deleteTyped.trim() !== deleteTarget.name.trim()) {
      setDeleteError(
        isAr
          ? "اكتب اسم المستثمر بالضبط للتأكيد"
          : "Type the investor name exactly to confirm"
      );
      return;
    }

    setDeleteLoading(true);
    setDeleteError(null);
    try {
      const params = new URLSearchParams({ confirm: deleteTarget.id });
      if (deleteForce) params.set("force", "1");

      const res = await fetch(
        `/api/investors/${deleteTarget.id}?${params.toString()}`,
        { method: "DELETE" }
      );

      const text = await res.text();
      let data: any = {};
      try { data = text ? JSON.parse(text) : {}; } catch {}

      if (!res.ok) {
        setDeleteError(
          data.error ||
            (isAr
              ? `تعذر الحذف (رمز ${res.status})`
              : `Failed to delete (code ${res.status})`)
        );
        return;
      }

      const deletedName = deleteTarget.name;
      setDeleteTarget(null);
      setDeleteTyped("");
      setDeleteForce(false);
      await loadData();
      router.refresh();
      flash(
        isAr
          ? `تم حذف ${deletedName} نهائيًا`
          : `${deletedName} deleted permanently`
      );
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : isAr
            ? "تعذر الاتصال بالخادم"
            : "Unable to connect to the server"
      );
    } finally {
      setDeleteLoading(false);
    }
  }

  const currentList = tab === "investors" ? investors : tab === "archived" ? archived : [];
  const filtered = useMemo(() => {
    if (tab === "pending") return [];
    return currentList.filter((i) => {
      const q = query.trim().toLowerCase();
      return !q || i.name.toLowerCase().includes(q) || (i.email && i.email.toLowerCase().includes(q)) || String(i.publicUserId || "").toLowerCase().includes(q);
    });
  }, [currentList, tab, query]);

  const counts = {
    investors: investors.length,
    pending: pending.length,
    archived: archived.length,
  };

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {isAr ? "المستثمرون" : "Investors"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {isAr
              ? "إدارة كاملة لكل من يثق بك."
              : "Complete management for everyone who trusts you."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreateInvestor && (
            <Button onClick={() => setCreateOpen(true)}>
              <UserPlus className="h-4 w-4" />{" "}
              {isAr ? "إنشاء مستثمر" : "Create investor"}
            </Button>
          )}
          <button
            onClick={() =>
              exportCSV(
                tab === "archived" ? archived : investors,
                tab === "archived" ? "archived-investors" : "investors"
              )
            }
            disabled={tab === "pending" || (tab === "archived" ? archived.length === 0 : investors.length === 0)}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            {isAr ? "تصدير CSV" : "Export CSV"}
          </button>
          {canDeleteInvestor && (
            <Button
              variant="danger"
              onClick={() => {
                setDeletePickerOpen(true);
                setDeleteError(null);
              }}
              disabled={investors.length === 0}
            >
              <Trash2 className="h-4 w-4" />
              {isAr ? "حذف مستثمر نهائيًا" : "Delete investor permanently"}
            </Button>
          )}
        </div>
      </div>

      {/* Toast — عائم أسفل الشاشة */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-800 shadow-lg dark:border-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300">
          ✓ {toast}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                active
                  ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                  : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {isAr ? t.labelAr : t.labelEn}
              {counts[t.key] > 0 && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                    t.key === "pending"
                      ? "bg-red-500 text-white motion-safe:animate-pulse"
                      : active
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  )}
                >
                  {counts[t.key]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search */}
      {tab !== "pending" && (
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? "ابحث بالاسم أو البريد أو معرّف المستثمر..."
                : "Search by name, email, or investor ID..."
            }
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pe-3 ps-10 text-sm shadow-sm transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={5} />
      ) : tab === "pending" ? (
        <PendingTab
          pending={pending}
          onApprove={approve}
          onReject={reject}
          actionLoading={actionLoading}
          isAr={isAr}
          locale={locale}
        />
      ) : tab === "archived" ? (
        <ArchivedTab
          archived={filtered}
          onRestore={restoreInvestor}
          actionLoading={actionLoading}
          isAr={isAr}
          locale={locale}
        />
      ) : (
        <ActiveTab
          investors={filtered}
          onArchive={archiveInvestor}
          onDelete={canDeleteInvestor ? openDeleteConfirm : undefined}
          actionLoading={actionLoading}
          isAr={isAr}
          locale={locale}
        />
      )}

      {/* === Create Modal === */}
      {createOpen && canCreateInvestor && (
        <div className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex min-h-full items-center justify-center">
            <form
              onSubmit={createInvestor}
              dir={isAr ? "rtl" : "ltr"}
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-investor-title"
              className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:max-h-[calc(100dvh-2.5rem)]"
            >
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-700 sm:px-6">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                    <UserPlus className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="create-investor-title" className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                      {isAr ? "إنشاء مستثمر جديد" : "Create a new investor"}
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      {isAr
                        ? "أدخل بيانات المستثمر وطريقة الدفع. ستظهر الحقول المناسبة للطريقة المختارة فقط."
                        : "Enter investor details and payment method. Only fields relevant to the selected method will appear."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  disabled={createLoading}
                  className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label={isAr ? "إغلاق" : "Close"}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                <section className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {isAr ? "البيانات الشخصية" : "Personal information"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {isAr
                        ? "الاسم مطلوب، ويمكن إضافة وسيلة تواصل اختيارية."
                        : "Name is required; contact info is optional."}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "اسم المستثمر" : "Investor name"}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        required maxLength={120} autoComplete="name"
                        value={newInvestor.name}
                        onChange={(e) => setNewInvestor({ ...newInvestor, name: e.target.value })}
                        placeholder={isAr ? "أدخل الاسم الكامل" : "Enter full name"}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "رقم الجوال" : "Mobile number"}
                      </label>
                      <input
                        type="tel" autoComplete="tel"
                        value={newInvestor.phone}
                        onChange={(e) => setNewInvestor({ ...newInvestor, phone: e.target.value })}
                        placeholder={isAr ? "اختياري" : "Optional"}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "البريد الإلكتروني" : "Email address"}
                      </label>
                      <input
                        type="email" autoComplete="email" dir="ltr"
                        value={newInvestor.email}
                        onChange={(e) => setNewInvestor({ ...newInvestor, email: e.target.value })}
                        placeholder="name@example.com"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                </section>

                <section className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {isAr ? "طريقة الدفع وبياناتها" : "Payment method and details"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {isAr
                        ? "اختر نوعاً واحداً؛ لن تُرسل بيانات الطريقة الأخرى مع الطلب."
                        : "Choose one method; the other method's data will not be sent with the request."}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={newInvestor.paymentMethod === "bank"}
                      onClick={() => setNewInvestor({ ...newInvestor, paymentMethod: "bank" })}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-start transition ${newInvestor.paymentMethod === "bank" ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/15 dark:bg-blue-950/30" : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"}`}
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${newInvestor.paymentMethod === "bank" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300" : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"}`}>
                        <Building2 className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                          {isAr ? "حساب بنكي" : "Bank account"}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                          {isAr
                            ? "بنك، صاحب الحساب، ورقم الحساب"
                            : "Bank, holder, and account number"}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={newInvestor.paymentMethod === "crypto"}
                      onClick={() => setNewInvestor({ ...newInvestor, paymentMethod: "crypto" })}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-start transition ${newInvestor.paymentMethod === "crypto" ? "border-violet-500 bg-violet-50 ring-2 ring-violet-500/15 dark:bg-violet-950/30" : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"}`}
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${newInvestor.paymentMethod === "crypto" ? "bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300" : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"}`}>
                        <Wallet className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                          {isAr ? "محفظة عملة رقمية" : "Crypto wallet"}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                          {isAr
                            ? "الأصل الرقمي، الشبكة، والعنوان"
                            : "Asset, network, and address"}
                        </span>
                      </span>
                    </button>
                  </div>

                  {newInvestor.paymentMethod === "bank" ? (
                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/15 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "اسم البنك" : "Bank name"}{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          required value={newInvestor.bankName}
                          onChange={(e) => setNewInvestor({ ...newInvestor, bankName: e.target.value })}
                          placeholder={isAr ? "مثال: البنك الأهلي" : "e.g. Al Ahli Bank"}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "اسم صاحب الحساب" : "Account holder name"}{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          required value={newInvestor.bankAccountHolder}
                          onChange={(e) => setNewInvestor({ ...newInvestor, bankAccountHolder: e.target.value })}
                          placeholder={isAr ? "كما يظهر في البنك" : "As shown in the bank"}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "رقم الحساب" : "Account number"}{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          required dir="ltr" inputMode="numeric" autoComplete="off"
                          value={newInvestor.bankAccount}
                          onChange={(e) => setNewInvestor({ ...newInvestor, bankAccount: e.target.value })}
                          placeholder="Account number"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "رقم الآيبان (IBAN)" : "IBAN number"}
                        </label>
                        <input
                          dir="ltr" autoComplete="off"
                          value={newInvestor.iban}
                          onChange={(e) => setNewInvestor({ ...newInvestor, iban: e.target.value })}
                          placeholder="SA..."
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "رمز البنك الدولي (SWIFT/BIC)" : "SWIFT/BIC code"}
                        </label>
                        <input
                          dir="ltr" autoComplete="off"
                          value={newInvestor.swiftCode}
                          onChange={(e) => setNewInvestor({ ...newInvestor, swiftCode: e.target.value })}
                          placeholder={isAr ? "اختياري" : "Optional"}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-violet-100 bg-violet-50/50 p-4 dark:border-violet-900/50 dark:bg-violet-950/15 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "الأصل الرقمي" : "Crypto asset"}{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <select
                          required value={newInvestor.cryptoAsset}
                          onChange={(e) => setNewInvestor({ ...newInvestor, cryptoAsset: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="USDT">Tether (USDT)</option>
                          <option value="USDC">USD Coin (USDC)</option>
                          <option value="BTC">Bitcoin (BTC)</option>
                          <option value="ETH">Ethereum (ETH)</option>
                          <option value="BNB">BNB</option>
                          <option value="SOL">Solana (SOL)</option>
                          <option value="XRP">XRP</option>
                          <option value="OTHER">{isAr ? "أخرى" : "Other"}</option>
                        </select>
                      </div>
                      {newInvestor.cryptoAsset === "OTHER" && (
                        <div>
                          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                            {isAr ? "اسم الأصل الرقمي" : "Crypto asset name"}{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            required value={newInvestor.cryptoAssetCustom}
                            onChange={(e) => setNewInvestor({ ...newInvestor, cryptoAssetCustom: e.target.value })}
                            placeholder={isAr ? "اسم العملة أو رمزها" : "Asset name or symbol"}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                      )}
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "الشبكة (Network)" : "Network"}{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <select
                          required value={newInvestor.cryptoNetwork}
                          onChange={(e) => setNewInvestor({ ...newInvestor, cryptoNetwork: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="TRC20">TRON (TRC20)</option>
                          <option value="ERC20">Ethereum (ERC20)</option>
                          <option value="BEP20">BNB Smart Chain (BEP20)</option>
                          <option value="BTC">Bitcoin</option>
                          <option value="SOLANA">Solana</option>
                          <option value="POLYGON">Polygon</option>
                          <option value="ARBITRUM">Arbitrum</option>
                          <option value="XRP_LEDGER">XRP Ledger</option>
                          <option value="OTHER">{isAr ? "شبكة أخرى" : "Other network"}</option>
                        </select>
                      </div>
                      {newInvestor.cryptoNetwork === "OTHER" && (
                        <div>
                          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                            {isAr ? "اسم الشبكة" : "Network name"}{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            required value={newInvestor.cryptoNetworkCustom}
                            onChange={(e) => setNewInvestor({ ...newInvestor, cryptoNetworkCustom: e.target.value })}
                            placeholder={isAr ? "اكتب اسم الشبكة بدقة" : "Enter the exact network name"}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "عنوان المحفظة" : "Wallet address"}{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          required dir="ltr" autoComplete="off" spellCheck={false}
                          value={newInvestor.walletAddress}
                          onChange={(e) => setNewInvestor({ ...newInvestor, walletAddress: e.target.value })}
                          placeholder={isAr ? "أدخل عنوان المحفظة بدقة" : "Enter the exact wallet address"}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {isAr ? "Memo / Tag (اختياري)" : "Memo / Tag (optional)"}
                        </label>
                        <input
                          dir="ltr" autoComplete="off"
                          value={newInvestor.walletMemo}
                          onChange={(e) => setNewInvestor({ ...newInvestor, walletMemo: e.target.value })}
                          placeholder={isAr ? "مطلوب لبعض الشبكات والمحافظ فقط" : "Required for some networks and wallets only"}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <p className="sm:col-span-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                        {isAr
                          ? "تأكد من تطابق الأصل والشبكة مع عنوان المحفظة قبل الحفظ؛ إرسال الأصول عبر شبكة خاطئة قد يؤدي إلى فقدانها."
                          : "Make sure the asset and network match the wallet address before saving; sending assets on the wrong network may cause them to be lost."}
                      </p>
                    </div>
                  )}
                </section>

                <section className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {isAr ? "تفاصيل الاستثمار" : "Investment details"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {isAr
                        ? "عملة رأس المال مستقلة عن أصل الدفع الرقمي."
                        : "Capital currency is independent of the crypto payment asset."}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "مبلغ الاشتراك" : "Subscription amount"}
                      </label>
                      <input
                        type="number" min="0" step="0.01" inputMode="decimal"
                        value={newInvestor.initialCapital}
                        onChange={(e) => setNewInvestor({ ...newInvestor, initialCapital: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "عملة رأس المال" : "Capital currency"}
                      </label>
                      <select
                        value={newInvestor.currency}
                        onChange={(e) => setNewInvestor({ ...newInvestor, currency: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="SAR">{isAr ? "ريال سعودي (SAR)" : "Saudi Riyal (SAR)"}</option>
                        <option value="USD">{isAr ? "دولار أمريكي (USD)" : "US Dollar (USD)"}</option>
                        <option value="EUR">{isAr ? "يورو (EUR)" : "Euro (EUR)"}</option>
                        <option value="AED">{isAr ? "درهم إماراتي (AED)" : "UAE Dirham (AED)"}</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "الأرباح" : "Profits"}
                      </label>
                      <input
                        type="number" min="0" step="0.01" inputMode="decimal"
                        value={newInvestor.profits}
                        onChange={(e) => setNewInvestor({ ...newInvestor, profits: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "مدة الاشتراك" : "Subscription duration"}
                      </label>
                      <select
                        value={newInvestor.duration}
                        onChange={(e) => setNewInvestor({ ...newInvestor, duration: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="daily">{isAr ? "يومية" : "Daily"}</option>
                        <option value="weekly">{isAr ? "أسبوعية" : "Weekly"}</option>
                        <option value="monthly">{isAr ? "شهرية" : "Monthly"}</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isAr ? "تاريخ الانضمام" : "Join date"}
                      </label>
                      <input
                        type="date" value={newInvestor.joinDate}
                        onChange={(e) => setNewInvestor({ ...newInvestor, joinDate: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                </section>
              </div>

              <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-700 dark:bg-slate-800/50 sm:flex-row sm:justify-end sm:px-6">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={createLoading} className="w-full sm:w-auto">
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button type="submit" disabled={createLoading} className="w-full sm:w-auto">
                  {createLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />{" "}
                      {isAr ? "جاري الإنشاء..." : "Creating..."}
                    </>
                  ) : isAr ? (
                    "إنشاء واعتماد المستثمر"
                  ) : (
                    "Create and approve investor"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === Delete Picker Modal === */}
      {deletePickerOpen && !deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div
            dir={isAr ? "rtl" : "ltr"}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {isAr ? "اختر مستثمرًا للحذف" : "Choose an investor to delete"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {isAr
                      ? "الحذف نهائي ولا يمكن التراجع. السجلات المالية تبقى محفوظة."
                      : "Deletion is permanent and cannot be undone. Financial records remain saved."}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeletePickerOpen(false)}
                className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label={isAr ? "إغلاق" : "Close"}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-700">
              {investors.length === 0 ? (
                <li className="p-8 text-center text-sm text-slate-500">
                  {isAr ? "لا يوجد مستثمرون." : "No investors."}
                </li>
              ) : (
                investors.map((inv) => (
                  <li key={inv.id}>
                    <button
                      onClick={() => openDeleteConfirm(inv.id, inv.name)}
                      className="flex w-full items-center justify-between gap-3 px-6 py-3 text-start transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{inv.name}</p>
                        {inv.email && <p className="text-xs text-slate-500" dir="ltr">{inv.email}</p>}
                      </div>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}

      {/* === Delete Confirm Modal === */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div
            dir={isAr ? "rtl" : "ltr"}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-start gap-3 p-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? "حذف نهائي" : "Permanent deletion"}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {isAr ? (
                    <>
                      سيتم حذف <b className="text-slate-900 dark:text-white">{deleteTarget.name}</b> نهائيًا مع كل
                      الأرباح والطلبات وروابط الدعوة. لا يمكن التراجع.
                    </>
                  ) : (
                    <>
                      <b className="text-slate-900 dark:text-white">{deleteTarget.name}</b> will be permanently deleted along with all profits, requests, and invitation links. This cannot be undone.
                    </>
                  )}
                </p>
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  {isAr
                    ? "السجلات المالية (إن وُجدت) تبقى محفوظة لأغراض المحاسبة."
                    : "Financial records (if any) remain saved for accounting purposes."}
                </p>

                <label className="mt-4 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {isAr
                    ? "اكتب اسم المستثمر للتأكيد:"
                    : "Type the investor name to confirm:"}
                </label>
                <input
                  value={deleteTyped}
                  onChange={(e) => setDeleteTyped(e.target.value)}
                  placeholder={deleteTarget.name}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />

                <label className="mt-3 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={deleteForce}
                    onChange={(e) => setDeleteForce(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    {isAr
                      ? "فرض الحذف حتى مع وجود قيود مالية أو طلبات معلّقة"
                      : "Force deletion even with financial constraints or pending requests"}
                  </span>
                </label>

                {deleteError && (
                  <p className="mt-3 whitespace-pre-wrap rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                    {deleteError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
              <Button
                variant="outline"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteTyped("");
                  setDeleteForce(false);
                  setDeleteError(null);
                }}
                disabled={deleteLoading}
              >
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                variant="danger"
                onClick={confirmDelete}
                disabled={deleteLoading || deleteTyped.trim() !== deleteTarget.name.trim()}
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />{" "}
                    {isAr ? "جارٍ الحذف..." : "Deleting..."}
                  </>
                ) : isAr ? (
                  "حذف نهائي"
                ) : (
                  "Delete permanently"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActiveTab({
  investors,
  onArchive,
  onDelete,
  actionLoading,
  isAr,
  locale,
}: {
  investors: any[];
  onArchive: (id: string, name: string) => void;
  onDelete?: (id: string, name: string) => void;
  actionLoading: string | null;
  isAr: boolean;
  locale: string;
}) {
  if (investors.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
          <Users className="h-8 w-8 text-slate-400 dark:text-slate-500" />
        </div>
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          {isAr ? "لا يوجد مستثمرون مطابقون." : "No matching investors."}
        </p>
      </div>
    );
  }

  const durLabel = (d: string) =>
    d === "daily"
      ? isAr
        ? "يومية"
        : "Daily"
      : d === "weekly"
        ? isAr
          ? "أسبوعية"
          : "Weekly"
        : isAr
          ? "شهرية"
          : "Monthly";

  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800 md:block">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? "المستثمر" : "Investor"}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? "الحالة" : "Status"}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? "الرصيد" : "Balance"}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? "مدة الاشتراك" : "Duration"}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? "تاريخ الانضمام" : "Join date"}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? "الإجراءات" : "Actions"}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {investors.map((i) => (
              <tr key={i.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                      {i.name[0]}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-slate-900 dark:text-white">{i.name}</p>
                        {i.accountVerified === true && <VerifiedBadge />}
                      </div>
                      <p className="text-xs text-slate-500">{i.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <StatusPill status={i.status} label={statusText(i.status, isAr)} />
                    <span
                      className={cn(
                        "w-fit rounded-full px-2 py-0.5 text-[10px] font-medium",
                        i.accessActivated
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                      )}
                    >
                      {i.accessActivated
                        ? isAr
                          ? "الدخول مفعّل"
                          : "Access enabled"
                        : isAr
                          ? "الدخول غير مفعّل"
                          : "Access disabled"}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-semibold tabular-nums text-slate-900 dark:text-white">
                  {i.balance} {i.currency || "SAR"}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                  {durLabel(i.duration)}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                  {i.joinedAt ? new Date(i.joinedAt).toLocaleDateString(locale) : "-"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/app/investors/${i.id}`}
                      className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                    >
                      {isAr ? "عرض" : "View"}
                    </Link>
                    <button
                      onClick={() => onArchive(i.id, i.name)}
                      disabled={actionLoading === i.id}
                      className="rounded-lg bg-amber-50 p-1.5 text-amber-600 transition hover:bg-amber-100 disabled:opacity-50 dark:bg-amber-900/30 dark:text-amber-400 dark:hover:bg-amber-900/50"
                      title={isAr ? "أرشفة المستثمر" : "Archive investor"}
                    >
                      {actionLoading === i.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </button>
                    {onDelete && (
                      <button
                        onClick={() => onDelete(i.id, i.name)}
                        disabled={actionLoading === i.id}
                        className="rounded-lg bg-red-50 p-1.5 text-red-600 transition hover:bg-red-100 disabled:opacity-50 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50"
                        title={isAr ? "حذف نهائي" : "Delete permanently"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {investors.map((i) => (
          <div
            key={i.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                  {i.name[0]}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-900 dark:text-white">{i.name}</p>
                    {i.accountVerified === true && <VerifiedBadge />}
                  </div>
                  <p className="text-xs text-slate-500">{i.email}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusPill status={i.status} label={statusText(i.status, isAr)} />
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-medium",
                    i.accessActivated
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                  )}
                >
                  {i.accessActivated
                    ? isAr
                      ? "الدخول مفعّل"
                      : "Access enabled"
                    : isAr
                      ? "الدخول غير مفعّل"
                      : "Access disabled"}
                </span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-700">
              <div>
                <p className="text-xs text-slate-500">
                  {isAr ? "الرصيد" : "Balance"}
                </p>
                <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {i.balance} {i.currency || "SAR"}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/app/investors/${i.id}`}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                >
                  {isAr ? "عرض" : "View"}
                </Link>
                <button
                  onClick={() => onArchive(i.id, i.name)}
                  disabled={actionLoading === i.id}
                  className="rounded-lg bg-amber-50 p-1.5 text-amber-600 transition hover:bg-amber-100 disabled:opacity-50 dark:bg-amber-900/30 dark:text-amber-400"
                >
                  {actionLoading === i.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Archive className="h-4 w-4" />
                  )}
                </button>
                {onDelete && (
                  <button
                    onClick={() => onDelete(i.id, i.name)}
                    disabled={actionLoading === i.id}
                    className="rounded-lg bg-red-50 p-1.5 text-red-600 transition hover:bg-red-100 disabled:opacity-50 dark:bg-red-900/30 dark:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function PendingTab({
  pending,
  onApprove,
  onReject,
  actionLoading,
  isAr,
  locale,
}: {
  pending: any[];
  onApprove: (id: string, name: string) => void;
  onReject: (id: string, name: string) => void;
  actionLoading: string | null;
  isAr: boolean;
  locale: string;
}) {
  if (pending.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
          <UserPlus className="h-8 w-8 text-slate-400 dark:text-slate-500" />
        </div>
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          {isAr ? "لا توجد طلبات انضمام جديدة." : "No new join requests."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {pending.map((p) => (
        <div
          key={p.id}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                {p.name[0]}
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-white">{p.name}</p>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Mail className="h-3 w-3" /> {p.email}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              {new Date(p.date).toLocaleDateString(locale)}
            </p>
          </div>
          <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-700">
            <Button
              size="sm"
              className="flex-1 bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={() => onApprove(p.id, p.name)}
              disabled={actionLoading === p.id}
            >
              {actionLoading === p.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Check className="h-4 w-4" /> {isAr ? "موافقة" : "Approve"}
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="danger"
              className="flex-1"
              onClick={() => onReject(p.id, p.name)}
              disabled={actionLoading === p.id}
            >
              <X className="h-4 w-4" /> {isAr ? "رفض" : "Reject"}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ArchivedTab({
  archived,
  onRestore,
  actionLoading,
  isAr,
  locale,
}: {
  archived: any[];
  onRestore: (id: string, name: string) => void;
  actionLoading: string | null;
  isAr: boolean;
  locale: string;
}) {
  if (archived.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
          <Archive className="h-8 w-8 text-slate-400 dark:text-slate-500" />
        </div>
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          {isAr ? "لا يوجد مستثمرون في الأرشيف." : "No archived investors."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {archived.map((i) => (
        <div
          key={i.id}
          className="rounded-2xl border border-slate-200 bg-slate-50 p-4 opacity-90 transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800/50"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-500 dark:bg-slate-700">
                {i.name[0]}
              </div>
              <div>
                <p className="font-medium text-slate-700 dark:text-slate-300">{i.name}</p>
                <p className="text-xs text-slate-500">{i.email}</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-400">
              {isAr ? "مؤرشف" : "Archived"}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
            <div className="text-xs text-slate-500">
              <p>
                {isAr ? "الرصيد:" : "Balance:"} {i.balance} {i.currency || "SAR"}
              </p>
              {i.archivedAt && (
                <p className="mt-1">
                  {isAr ? "أُرشف في" : "Archived on"}{" "}
                  {new Date(i.archivedAt).toLocaleDateString(locale)}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Link
                href={`/app/investors/${i.id}`}
                className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300"
              >
                {isAr ? "عرض" : "View"}
              </Link>
              <Button
                size="sm"
                onClick={() => onRestore(i.id, i.name)}
                disabled={actionLoading === i.id}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {actionLoading === i.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <ArchiveRestore className="h-4 w-4" />{" "}
                    {isAr ? "استعادة" : "Restore"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
