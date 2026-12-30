"use client";

import { VerifiedBadge } from "@/components/ui/verified-badge";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban, Pencil, Loader2, X, CheckCircle2, Power, Wallet, Link2, Copy,
  Users, TrendingUp, Briefcase, Percent, Phone, Mail, Calendar, ShieldCheck,
  AlertCircle, Smartphone, History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatSAR, investorStatusLabel, requestStatusLabel, requestTypeLabel } from "@/lib/demo-data";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    tabOverview: "نظرة عامة",
    tabProfits: "الأرباح",
    tabRequests: "الطلبات",
    tabAudit: "سجل التدقيق",

    loadingErr: "تعذر تحميل بيانات المستثمر",
    sessionExpired: "انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.",
    forbidden: "لا تملك صلاحية عرض بيانات هذا المستثمر.",
    notFound: "المستثمر غير موجود.",
    connErr: "تعذر الاتصال بالخادم. حاول مرة أخرى.",
    backHome: "العودة",
    saveFail: "فشل الحفظ",
    addFail: "فشل الإضافة",
    invalidAmount: "أدخل مبلغاً أكبر من 0",

    joined: "انضم",
    accessOn: "الدخول مفعّل",
    accessOff: "الدخول غير مفعّل",
    accessGranted: "الدخول مفعّل",
    accessDenied: "الدخول غير مفعّل",

    capitalBtn: "رأس المال",
    editBtn: "تعديل",
    suspendBtn: "تعليق",
    reactivateBtn: "إعادة تفعيل",
    suspendPromptTitle: "سبب التعليق:",
    suspendDefault: "مخالفة الشروط",

    rebindTitle: "استعادة ربط الهاتف",
    rebindDesc: "للمستثمر الذي فقد جهازه. يُبطل ربط الجهاز السابق بعد تأكيد المستثمر على الجهاز الجديد.",
    rebindBtn: "إصدار رابط استعادة (15 دقيقة)",
    rebindConfirm: "إصدار رابط استعادة الهاتف سيبطل الرابط السابق. هل تريد المتابعة؟",
    rebindIssueFail: "تعذر إصدار رابط استعادة الهاتف",
    rebindIssueSuccess: "تم إصدار الرابط ونسخه. صلاحيته 15 دقيقة واستخدام واحد.",
    rebindCopySuccess: "تم نسخ رابط الاستعادة",
    copyBtn: "نسخ الرابط",
    expiresLabel: "ينتهي:",

    inviteMgmtTitle: "إدارة رابط دعوة المستثمر",
    inviteReservedId: "المعرّف الشخصي المحجوز:",
    inviteReserveLater: "سيُحجز عند إنشاء الرابط",
    inviteActive: "رابط نشط",
    inviteNoExpiry: "بدون تاريخ انتهاء",
    inviteNoActive: "لا يوجد رابط نشط حالياً. اختر المدة ثم أنشئ رابطاً.",
    inviteCreateBtn: "إنشاء رابط الدعوة",
    inviteCreateNewBtn: "إنشاء رابط جديد",
    inviteRevokeBtn: "إلغاء الرابط",
    inviteIssueFail: "تعذر إصدار رابط الدعوة",
    inviteRevokeFail: "تعذر إلغاء الرابط",
    inviteRevokeConfirm: "هل تريد إلغاء رابط الدعوة الحالي فوراً؟",
    inviteIssueSuccess: "تم إصدار رابط الدخول ونسخه. الرابط السابق غير المستخدم أُبطل تلقائياً.",
    inviteRevokeSuccess: "تم إبطال رابط الدعوة.",
    inviteCopySuccess: "تم نسخ رابط الدخول",

    dur1h: "ساعة واحدة",
    dur1d: "24 ساعة",
    dur3d: "3 أيام",
    dur7d: "7 أيام",
    dur30d: "30 يوماً",
    durNever: "بدون انتهاء",

    kpiCapital: "رأس المال",
    kpiBalance: "الرصيد الحالي",
    kpiProfits: "إجمالي الأرباح",
    kpiRoi: "ROI",

    overviewStatus: "الحالة:",
    overviewSuspensionReason: "سبب التعليق:",
    overviewKyc: "KYC:",
    overviewPhone: "الجوال:",
    kycVerified: "موثّق",
    kycPending: "بانتظار التحقق",
    kycNotRequired: "غير مطلوب",

    noProfits: "لا توجد أرباح مسجّلة بعد.",
    thDate: "التاريخ",
    thAmount: "المبلغ",
    thNote: "الملاحظة",

    noRequests: "لا توجد طلبات.",
    thType: "النوع",
    thStatus: "الحالة",
    thBankOrPlatform: "البنك / المنصة والعملة",
    thView: "عرض",
    viewLink: "عرض",

    noAudit: "لا توجد سجلات لهذا المستثمر بعد.",
    auditImmutable: "سجل التدقيق دائم ولا يمكن تعديله.",

    editTitle: "تعديل بيانات المستثمر",
    editName: "الاسم الكامل",
    editEmail: "البريد الإلكتروني",
    editEmailHint: "تغيير البريد غير متاح من هذه الشاشة حتى مزامنته مع نظام تسجيل الدخول.",
    editPhone: "رقم الجوال",
    editPhonePh: "+966...",
    cancel: "إلغاء",
    save: "حفظ",
    saving: "جارٍ الحفظ...",

    capTitle: "إضافة رأس مال",
    capBodyPrefix: "رأس المال الحالي لـ",
    capBodySuffix: "هو",
    capLabel: "المبلغ الإضافي (ر.س)",
    capPlaceholder: "مثال: 50000",
    add: "إضافة",
  },
  en: {
    tabOverview: "Overview",
    tabProfits: "Profits",
    tabRequests: "Requests",
    tabAudit: "Audit log",

    loadingErr: "Could not load investor data",
    sessionExpired: "Session expired. Please sign in again.",
    forbidden: "You don't have permission to view this investor.",
    notFound: "Investor not found.",
    connErr: "Could not reach the server. Try again.",
    backHome: "Back",
    saveFail: "Save failed",
    addFail: "Add failed",
    invalidAmount: "Enter an amount greater than 0",

    joined: "Joined",
    accessOn: "Access enabled",
    accessOff: "Access disabled",
    accessGranted: "Access enabled",
    accessDenied: "Access disabled",

    capitalBtn: "Capital",
    editBtn: "Edit",
    suspendBtn: "Suspend",
    reactivateBtn: "Reactivate",
    suspendPromptTitle: "Suspension reason:",
    suspendDefault: "Terms violation",

    rebindTitle: "Restore device binding",
    rebindDesc: "For investors who lost their device. The previous binding is invalidated after the investor confirms on the new device.",
    rebindBtn: "Issue rebind link (15 min)",
    rebindConfirm: "Issuing a device rebind link will invalidate the previous link. Continue?",
    rebindIssueFail: "Could not issue rebind link",
    rebindIssueSuccess: "Link issued and copied. Valid for 15 minutes, single use.",
    rebindCopySuccess: "Rebind link copied",
    copyBtn: "Copy link",
    expiresLabel: "Expires:",

    inviteMgmtTitle: "Manage investor invite link",
    inviteReservedId: "Reserved public ID:",
    inviteReserveLater: "Will be reserved when the link is created",
    inviteActive: "Active link",
    inviteNoExpiry: "No expiry",
    inviteNoActive: "No active link currently. Choose duration then create a link.",
    inviteCreateBtn: "Create invite link",
    inviteCreateNewBtn: "Create new link",
    inviteRevokeBtn: "Revoke link",
    inviteIssueFail: "Could not issue invite link",
    inviteRevokeFail: "Could not revoke link",
    inviteRevokeConfirm: "Revoke the current invite link immediately?",
    inviteIssueSuccess: "Access link issued and copied. Previous unused link was auto-revoked.",
    inviteRevokeSuccess: "Invite link revoked.",
    inviteCopySuccess: "Access link copied",

    dur1h: "1 hour",
    dur1d: "24 hours",
    dur3d: "3 days",
    dur7d: "7 days",
    dur30d: "30 days",
    durNever: "Never expires",

    kpiCapital: "Capital",
    kpiBalance: "Current balance",
    kpiProfits: "Total profits",
    kpiRoi: "ROI",

    overviewStatus: "Status:",
    overviewSuspensionReason: "Suspension reason:",
    overviewKyc: "KYC:",
    overviewPhone: "Mobile:",
    kycVerified: "Verified",
    kycPending: "Pending verification",
    kycNotRequired: "Not required",

    noProfits: "No profits recorded yet.",
    thDate: "Date",
    thAmount: "Amount",
    thNote: "Note",

    noRequests: "No requests.",
    thType: "Type",
    thStatus: "Status",
    thBankOrPlatform: "Bank / platform & currency",
    thView: "View",
    viewLink: "View",

    noAudit: "No log entries for this investor yet.",
    auditImmutable: "Audit log is permanent and cannot be modified.",

    editTitle: "Edit investor details",
    editName: "Full name",
    editEmail: "Email address",
    editEmailHint: "Changing the email isn't available here until synced with the auth system.",
    editPhone: "Mobile number",
    editPhonePh: "+966...",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",

    capTitle: "Add capital",
    capBodyPrefix: "Current capital for",
    capBodySuffix: "is",
    capLabel: "Additional amount (SAR)",
    capPlaceholder: "e.g. 50000",
    add: "Add",
  },
} as const;

const DURATION_OPTIONS = [
  { value: "1h", key: "dur1h" },
  { value: "1d", key: "dur1d" },
  { value: "3d", key: "dur3d" },
  { value: "7d", key: "dur7d" },
  { value: "30d", key: "dur30d" },
  { value: "never", key: "durNever" },
] as const;

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

export function InvestorDetail({ id, canIssueAccessLink }: { id: string; canIssueAccessLink: boolean }) {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const tabs = [
    { key: "overview", label: t.tabOverview, icon: Users },
    { key: "profits", label: t.tabProfits, icon: TrendingUp },
    { key: "requests", label: t.tabRequests, icon: Briefcase },
    { key: "audit", label: t.tabAudit, icon: History },
  ] as const;

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [capitalModalOpen, setCapitalModalOpen] = useState(false);
  const [capitalAmount, setCapitalAmount] = useState("");
  const [capitalIdempotencyKey, setCapitalIdempotencyKey] = useState("");
  const [accessInviteLoading, setAccessInviteLoading] = useState(false);
  const [accessInviteUrl, setAccessInviteUrl] = useState<string | null>(null);
  const [inviteDuration, setInviteDuration] = useState("7d");
  const [inviteActionLoading, setInviteActionLoading] = useState(false);
  const [deviceRebindLoading, setDeviceRebindLoading] = useState(false);
  const [deviceRebindUrl, setDeviceRebindUrl] = useState<string | null>(null);
  const [deviceRebindExpiry, setDeviceRebindExpiry] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/investors/${id}`, { cache: "no-store" });
      let d: any = null;
      try { d = await res.json(); } catch { d = null; }

      if (!res.ok || !d || d.error) {
        let msg = d?.error || t.loadingErr;
        if (res.status === 401) msg = t.sessionExpired;
        else if (res.status === 403) msg = t.forbidden;
        else if (res.status === 404) msg = t.notFound;
        setError(msg);
        setData(null);
      } else {
        setData(d);
        setForm({ name: d.investor.name, email: d.investor.email, phone: d.investor.phone || "" });
      }
    } catch {
      setError(t.connErr);
      setData(null);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function saveEdit() {
    setSaving(true);
    const res = await fetch(`/api/investors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      setEditOpen(false);
      load();
    } else {
      const d = await res.json().catch(() => ({}));
      alert(d.error || t.saveFail);
    }
  }

  async function submitCapital() {
    const amount = Number(capitalAmount) || 0;
    if (amount <= 0) return alert(t.invalidAmount);

    setSaving(true);
    const requestKey =
      capitalIdempotencyKey ||
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `capital-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    if (!capitalIdempotencyKey) setCapitalIdempotencyKey(requestKey);
    const res = await fetch(`/api/investors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addCapital: amount, idempotencyKey: requestKey }),
    });
    setSaving(false);
    if (res.ok) {
      setCapitalModalOpen(false);
      setCapitalAmount("");
      setCapitalIdempotencyKey("");
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || t.addFail);
    }
  }

  async function createAccessInvite() {
    setAccessInviteLoading(true);
    try {
      const response = await fetch(`/api/investors/${id}/access-invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ duration: inviteDuration }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.inviteUrl)
        throw new Error(result.error || t.inviteIssueFail);
      const fullUrl = `${window.location.origin}${result.inviteUrl}`;
      setAccessInviteUrl(fullUrl);
      try { await navigator.clipboard.writeText(fullUrl); } catch {}
      await load();
      alert(t.inviteIssueSuccess);
    } catch (error) {
      alert(error instanceof Error ? error.message : t.inviteIssueFail);
    } finally {
      setAccessInviteLoading(false);
    }
  }

  async function revokeAccessInvite() {
    if (!confirm(t.inviteRevokeConfirm)) return;
    setInviteActionLoading(true);
    try {
      const response = await fetch(`/api/investors/${id}/access-invite`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || t.inviteRevokeFail);
      setAccessInviteUrl(null);
      await load();
      alert(t.inviteRevokeSuccess);
    } catch (error) {
      alert(error instanceof Error ? error.message : t.inviteRevokeFail);
    } finally {
      setInviteActionLoading(false);
    }
  }

  async function copyAccessInvite() {
    if (!accessInviteUrl) return;
    try {
      await navigator.clipboard.writeText(accessInviteUrl);
      alert(t.inviteCopySuccess);
    } catch {
      alert(accessInviteUrl);
    }
  }

  async function createDeviceRebindLink() {
    if (!confirm(t.rebindConfirm)) return;
    setDeviceRebindLoading(true);
    try {
      const response = await fetch(`/api/investors/${id}/device-rebind`, { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.url)
        throw new Error(result.error || t.rebindIssueFail);
      const fullUrl = `${window.location.origin}${result.url}`;
      setDeviceRebindUrl(fullUrl);
      setDeviceRebindExpiry(result.expiresAt || null);
      try { await navigator.clipboard.writeText(fullUrl); } catch {}
      alert(t.rebindIssueSuccess);
    } catch (error) {
      alert(error instanceof Error ? error.message : t.rebindIssueFail);
    } finally {
      setDeviceRebindLoading(false);
    }
  }

  async function copyDeviceRebindLink() {
    if (!deviceRebindUrl) return;
    try {
      await navigator.clipboard.writeText(deviceRebindUrl);
      alert(t.rebindCopySuccess);
    } catch {
      alert(deviceRebindUrl);
    }
  }

  async function toggleSuspend() {
    if (!data) return;
    const newStatus = data.investor.status === "suspended" ? "active" : "suspended";
    const reason =
      newStatus === "suspended" ? prompt(t.suspendPromptTitle, t.suspendDefault) : null;
    if (newStatus === "suspended" && (!reason || !reason.trim())) return;

    setSaving(true);
    const res = await fetch(`/api/investors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus, reason }),
    });
    setSaving(false);
    if (res.ok) load();
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center" dir={dir}>
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800" dir={dir}>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
          <AlertCircle className="h-8 w-8" />
        </div>
        <p className="mt-4 text-slate-600 dark:text-slate-400">{error || t.notFound}</p>
        <Link
          href="/app/investors"
          className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
        >
          ← {t.backHome}
        </Link>
      </div>
    );
  }

  const { investor, profits, requests, auditLog } = data;
  const isSuspended = investor.status === "suspended";
  const capital = investor.capital || 0;
  const balance = investor.balance || 0;
  const totalProfits = investor.totalProfits || 0;
  const roi = capital > 0 ? (totalProfits / capital) * 100 : 0;
  const accessIsActive =
    investor.accessActivated === true ||
    investor.accessStatus === "active" ||
    Boolean(investor.passwordHash);

  const statusLabelAr =
    investorStatusLabel[investor.status as keyof typeof investorStatusLabel] || investor.status;
  const statusLabelEn: Record<string, string> = {
    active: "Active",
    suspended: "Suspended",
    pending: "Pending",
    archived: "Archived",
  };
  const statusLabel = isAr ? statusLabelAr : statusLabelEn[investor.status] || investor.status;

  const reqTypeLabel = (type: string) =>
    isAr ? requestTypeLabel[type as keyof typeof requestTypeLabel] || type : ({
      deposit: "Deposit", withdrawal: "Withdrawal", profit: "Profit",
    } as Record<string, string>)[type] || type;

  const reqStatusLabel = (status: string) =>
    isAr ? requestStatusLabel[status as keyof typeof requestStatusLabel] || status : ({
      pending: "Pending", approved: "Approved", rejected: "Rejected",
    } as Record<string, string>)[status] || status;

  return (
    <div className="space-y-6 pb-20" dir={dir} lang={language}>
      {/* Header card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="relative p-6">
          <div
            className={cn(
              "pointer-events-none absolute inset-0 h-24 opacity-40",
              isSuspended
                ? "bg-gradient-to-b from-red-100 to-transparent dark:from-red-950/30"
                : "bg-gradient-to-b from-blue-100 to-transparent dark:from-blue-950/30"
            )}
          />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl font-bold shadow-sm ring-4 ring-white dark:ring-slate-800",
                  isSuspended ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400" : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                )}
              >
                {investor.name[0]}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    {investor.name}
                  </h1>
                  {investor.accountVerified === true && <VerifiedBadge />}
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                  <Mail className="h-3.5 w-3.5" /> <span dir="ltr">{investor.email}</span>
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {t.joined} {investor.joinedAt}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-medium",
                      isSuspended
                        ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                    )}
                  >
                    {statusLabel}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                      investor.accessActivated
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                    )}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {investor.accessActivated ? t.accessOn : t.accessOff}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setCapitalIdempotencyKey("");
                  setCapitalModalOpen(true);
                }}
                disabled={saving}
              >
                <Wallet className="h-4 w-4" /> {t.capitalBtn}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} disabled={saving}>
                <Pencil className="h-4 w-4" /> {t.editBtn}
              </Button>
              <Button
                variant={isSuspended ? "primary" : "danger"}
                size="sm"
                onClick={toggleSuspend}
                disabled={saving}
              >
                {isSuspended ? (
                  <><Power className="h-4 w-4" /> {t.reactivateBtn}</>
                ) : (
                  <><Ban className="h-4 w-4" /> {t.suspendBtn}</>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Device rebind */}
      {canIssueAccessLink && accessIsActive && (
        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm dark:border-amber-900/50 dark:bg-slate-800">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
              <Smartphone className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.rebindTitle}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{t.rebindDesc}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={createDeviceRebindLink}
                  disabled={deviceRebindLoading}
                >
                  {deviceRebindLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  {t.rebindBtn}
                </Button>
                {deviceRebindUrl && (
                  <Button size="sm" onClick={copyDeviceRebindLink}>
                    <Copy className="h-4 w-4" /> {t.copyBtn}
                  </Button>
                )}
              </div>
              {deviceRebindUrl && (
                <div className="mt-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-900/50">
                  <p className="break-all text-xs text-slate-700 dark:text-slate-300" dir="ltr">
                    {deviceRebindUrl}
                  </p>
                  {deviceRebindExpiry && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {t.expiresLabel} {new Date(deviceRebindExpiry).toLocaleString(dateLocale)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Access invite mgmt */}
      {canIssueAccessLink && !accessIsActive && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                <Link2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.inviteMgmtTitle}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t.inviteReservedId}{" "}
                  <b className="text-slate-700 dark:text-slate-200" dir="ltr">
                    {investor.publicUserId || t.inviteReserveLater}
                  </b>
                </p>
              </div>
            </div>
            <select
              value={inviteDuration}
              onChange={(e) => setInviteDuration(e.target.value)}
              className={inputCls + " max-w-[180px]"}
            >
              {DURATION_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>{t[d.key]}</option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            {(() => {
              const current = [...(data.accessInvites || [])]
                .reverse()
                .find(
                  (x: any) =>
                    !x.usedAt &&
                    !x.revokedAt &&
                    (!x.expiresAt || Date.parse(x.expiresAt) > Date.now())
                );
              return current ? (
                <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      {t.inviteActive}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {current.expiresAt
                        ? `${t.expiresLabel} ${new Date(current.expiresAt).toLocaleString(dateLocale)}`
                        : t.inviteNoExpiry}
                    </span>
                  </div>
                  {accessInviteUrl && (
                    <p className="break-all rounded-lg bg-white px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-300" dir="ltr">
                      {accessInviteUrl}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {accessInviteUrl && (
                      <Button size="sm" onClick={copyAccessInvite}>
                        <Copy className="h-4 w-4" /> {t.copyBtn}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={revokeAccessInvite}
                      disabled={inviteActionLoading}
                    >
                      {t.inviteRevokeBtn}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={createAccessInvite}
                      disabled={accessInviteLoading}
                    >
                      {t.inviteCreateNewBtn}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.inviteNoActive}</p>
                  <Button size="sm" onClick={createAccessInvite} disabled={accessInviteLoading}>
                    {accessInviteLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Link2 className="h-4 w-4" />
                    )}
                    {t.inviteCreateBtn}
                  </Button>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <Wallet className="h-4 w-4" />
            </span>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.kpiCapital}</p>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-400">
            {formatSAR(capital)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              <Briefcase className="h-4 w-4" />
            </span>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.kpiBalance}</p>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatSAR(balance)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
            </span>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.kpiProfits}</p>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatSAR(totalProfits)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg",
                roi >= 0
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
                  : "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
              )}
            >
              <Percent className="h-4 w-4" />
            </span>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.kpiRoi}</p>
          </div>
          <p
            className={cn(
              "mt-3 text-2xl font-bold tabular-nums",
              roi >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
            )}
          >
            {roi >= 0 ? "+" : ""}
            {roi.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Tabs card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
          {tabs.map((tb) => {
            const Icon = tb.icon;
            const active = tab === tb.key;
            return (
              <button
                key={tb.key}
                onClick={() => setTab(tb.key)}
                className={cn(
                  "flex items-center gap-2 whitespace-nowrap border-b-2 px-5 py-3 text-sm font-medium transition-colors",
                  active
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                    : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {tb.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {tab === "overview" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-slate-900/30">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.overviewStatus}</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{statusLabel}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-slate-900/30">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.overviewKyc}</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {investor.kycStatus === "verified"
                    ? t.kycVerified
                    : investor.kycStatus === "pending"
                      ? t.kycPending
                      : t.kycNotRequired}
                </p>
              </div>
              {investor.phone && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-slate-900/30">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.overviewPhone}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> <span dir="ltr">{investor.phone}</span>
                  </p>
                </div>
              )}
              {isSuspended && investor.suspensionReason && (
                <div className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
                    <AlertCircle className="h-4 w-4" /> {t.overviewSuspensionReason}
                  </p>
                  <p className="mt-1 text-sm text-red-800 dark:text-red-300">{investor.suspensionReason}</p>
                  {investor.suspendedAt && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {new Date(investor.suspendedAt).toLocaleString(dateLocale, { dateStyle: "short", timeStyle: "short" })}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === "profits" && (
            <div className="overflow-x-auto">
              {profits.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{t.noProfits}</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-slate-500 dark:text-slate-400">
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <th className="px-3 py-2.5 text-start font-medium">{t.thDate}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t.thAmount}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t.thNote}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {profits.map((p: any) => (
                      <tr key={p.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">{p.date}</td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                          {formatSAR(p.amount)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">{p.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === "requests" && (
            <div className="overflow-x-auto">
              {requests.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{t.noRequests}</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-slate-500 dark:text-slate-400">
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <th className="px-3 py-2.5 text-start font-medium">{t.thDate}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t.thType}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t.thAmount}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t.thStatus}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t.thBankOrPlatform}</th>
                      <th className="px-3 py-2.5"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {requests.map((r: any) => (
                      <tr key={r.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                          {new Date(r.createdAt).toLocaleDateString(dateLocale)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">{reqTypeLabel(r.type)}</td>
                        <td className="px-3 py-2.5 font-semibold text-slate-900 tabular-nums dark:text-white">
                          {r.amount ? formatSAR(r.amount) : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">{reqStatusLabel(r.status)}</td>
                        <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-400">
                          {r.payment?.destinationLogoUrl && (
                            <img
                              src={r.payment.destinationLogoUrl}
                              alt=""
                              className="mx-1 inline-block h-5 w-5 rounded object-contain"
                            />
                          )}
                          {r.payment?.destinationName || "—"} · {r.payment?.originalCurrency || "SAR"}
                          {r.payment?.transferReference && (
                            <span className="block font-mono">{r.payment.transferReference}</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-end">
                          <Link
                            href={`/app/approvals/${r.id}`}
                            className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                          >
                            {t.viewLink}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === "audit" && (
            <div className="space-y-2">
              {auditLog.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{t.noAudit}</p>
              ) : (
                auditLog.map((a: any) => (
                  <div
                    key={a.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3 text-sm transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/30 dark:hover:bg-slate-900/50"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900 dark:text-white">{a.action}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{a.details}</p>
                    </div>
                    <p className="whitespace-nowrap text-xs text-slate-400">
                      {new Date(a.timestamp).toLocaleString(dateLocale, { dateStyle: "short", timeStyle: "short" })}
                    </p>
                  </div>
                ))
              )}
              <p className="pt-2 text-center text-xs text-slate-400">{t.auditImmutable}</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" dir={dir}>
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                  <Pencil className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.editTitle}</h2>
              </div>
              <button
                onClick={() => setEditOpen(false)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t.editName}
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t.editEmail}
                </label>
                <input
                  type="email"
                  value={form.email}
                  readOnly
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400"
                />
                <p className="mt-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  {t.editEmailHint}
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t.editPhone}
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder={t.editPhonePh}
                  dir="ltr"
                  className={inputCls + " text-left"}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
              <Button variant="outline" onClick={() => setEditOpen(false)} disabled={saving}>
                {t.cancel}
              </Button>
              <Button onClick={saveEdit} disabled={saving}>
                {saving ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> {t.saving}</>
                ) : t.save}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Capital modal */}
      {capitalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" dir={dir}>
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                  <Wallet className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.capTitle}</h2>
              </div>
              <button
                onClick={() => setCapitalModalOpen(false)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t.capBodyPrefix} <strong className="text-slate-900 dark:text-white">{investor.name}</strong>{" "}
                {t.capBodySuffix} <strong className="text-slate-900 dark:text-white">{formatSAR(capital)}</strong>.
              </p>
              <label className="mb-1.5 mt-4 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.capLabel}
              </label>
              <input
                type="number"
                value={capitalAmount}
                onChange={(e) => setCapitalAmount(e.target.value)}
                placeholder={t.capPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-lg font-bold text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
              <Button variant="outline" onClick={() => setCapitalModalOpen(false)}>
                {t.cancel}
              </Button>
              <Button onClick={submitCapital} disabled={saving || !capitalAmount}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t.add}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}