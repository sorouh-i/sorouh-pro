"use client";

import { useEffect, useMemo, useState } from "react";
import {
  KeyRound, Link2, Loader2, Search, ShieldOff, Copy, Check, RefreshCw,
  AlertCircle, CheckCircle2, Users, Info,
} from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

type InvestorRow = {
  id: string;
  name: string;
  publicUserId?: string;
  email?: string;
  accessStatus?: string;
  hasAuthAccount: boolean;
};

const dict = {
  ar: {
    title: "إدارة روابط استعادة الحساب",
    subtitle: "إنشاء رابط آمن لإعادة تعيين كلمة المرور أو إلغاء جلسات الدخول للمستثمر. هذه الأدوات للمدير المصرّح فقط.",
    refresh: "تحديث",
    loading: "جارٍ تحميل الحسابات…",

    cardLinkTitle: "روابط استعادة",
    cardLinkBody: "رابط مؤقت لمستثمر محدد، يستخدم لتعيين كلمة مرور جديدة.",
    cardRevokeTitle: "إلغاء الجلسات",
    cardRevokeBody: "تدوير كلمة المرور لإبطال جلسات المصادقة القديمة، وإبطال جلسات InvestorDesk الموقعة، ثم إنشاء رابط استعادة جديد.",
    cardSafeTitle: "الاستخدام الآمن",
    cardSafeBody: "لا يتغير المعرّف الشخصي أو رأس المال أو الأرباح أو صلاحيات المستثمر.",

    bannerJwt: "بعد إلغاء الجلسات، قد تبقى رموز وصول JWT التي صدرت سابقاً صالحة حتى انتهاء مدتها وفق إعدادات Supabase؛ يتم رفض جلسات InvestorDesk القديمة بعد تسجيل وقت الإلغاء.",

    searchLabel: "البحث عن مستثمر",
    searchPlaceholder: "الاسم أو المعرّف الشخصي أو البريد",

    recoveryUrlLabel: "رابط استعادة كلمة المرور — انسخه وارسله للمستثمر عبر قناة موثوقة",
    copy: "نسخ الرابط",
    copied: "تم النسخ",
    recoveryHint: "مدة صلاحية الرابط تعتمد على إعدادات Auth في Supabase. الرابط حساس؛ لا ترسله في محادثة عامة.",

    thInvestor: "المستثمر",
    thId: "المعرّف",
    thAccountStatus: "حالة الحساب",
    thActions: "الإجراءات",

    noEmail: "لا يوجد بريد",
    authOk: "سيتم التحقق من ربط المصادقة",
    authMissing: "سيتم التحقق عند التنفيذ — قد يحتاج ربط حساب",

    generateLink: "إنشاء رابط",
    revokeSessions: "إلغاء الجلسات + رابط استعادة",

    errLoad: "تعذر تحميل المستثمرين",
    errLoadData: "تعذر تحميل البيانات",
    errAction: "تعذر تنفيذ العملية",
    errGeneric: "حدث خطأ غير متوقع",
    errCopy: "تعذر النسخ تلقائياً. حدد الرابط وانسخه يدوياً.",

    successLink: "تم إنشاء رابط استعادة لحساب {name}.",
    successRevoke: "تم إلغاء الجلسات القديمة وإنشاء رابط لإعادة تعيين كلمة المرور لحساب {name}.",

    empty: "لا توجد حسابات مطابقة.",
  },
  en: {
    title: "Account recovery links",
    subtitle: "Generate a secure link to reset the password or revoke the investor's login sessions. These tools are for authorized managers only.",
    refresh: "Refresh",
    loading: "Loading accounts...",

    cardLinkTitle: "Recovery links",
    cardLinkBody: "A temporary link for a specific investor, used to set a new password.",
    cardRevokeTitle: "Revoke sessions",
    cardRevokeBody: "Rotate the password to invalidate old authentication sessions, revoke signed InvestorDesk sessions, then generate a new recovery link.",
    cardSafeTitle: "Safe usage",
    cardSafeBody: "The public ID, capital, profits, and investor permissions are not changed.",

    bannerJwt: "After revoking sessions, JWT access tokens previously issued may remain valid until they expire according to your Supabase settings; old InvestorDesk sessions are rejected once the revocation time is recorded.",

    searchLabel: "Search for an investor",
    searchPlaceholder: "Name, public ID, or email",

    recoveryUrlLabel: "Password recovery link — copy it and send it to the investor via a trusted channel",
    copy: "Copy link",
    copied: "Copied",
    recoveryHint: "The link validity depends on your Supabase Auth settings. The link is sensitive; don't send it in a public chat.",

    thInvestor: "Investor",
    thId: "ID",
    thAccountStatus: "Account status",
    thActions: "Actions",

    noEmail: "No email",
    authOk: "Auth binding will be verified",
    authMissing: "Will be verified at execution — may need account linking",

    generateLink: "Generate link",
    revokeSessions: "Revoke sessions + recovery link",

    errLoad: "Could not load investors",
    errLoadData: "Could not load data",
    errAction: "Could not perform the operation",
    errGeneric: "An unexpected error occurred",
    errCopy: "Could not copy automatically. Select the link and copy it manually.",

    successLink: "Recovery link generated for {name}.",
    successRevoke: "Old sessions revoked and a password reset link generated for {name}.",

    empty: "No matching accounts.",
  },
} as const;

export default function AccountRecoveryClient() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";

  const [rows, setRows] = useState<InvestorRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [recoveryUrl, setRecoveryUrl] = useState("");
  const [copied, setCopied] = useState(false);

  async function fetchRows() {
    try {
      const response = await fetch("/api/admin/account-recovery", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || t.errLoad);
      setRows(payload.investors || []);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : t.errLoadData); }
    finally { setLoading(false); }
  }
  async function load() { setLoading(true); await fetchRows(); }
  useEffect(() => { void fetchRows(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => [r.name, r.publicUserId, r.email].some((v) => String(v || "").toLowerCase().includes(q)));
  }, [rows, query]);

  async function action(investor: InvestorRow, kind: "generate-link" | "revoke-sessions") {
    setBusyId(investor.id); setError(""); setSuccess(""); setRecoveryUrl(""); setCopied(false);
    try {
      const response = await fetch("/api/admin/account-recovery", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ investorId: investor.id, action: kind }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || t.errAction);
      setRecoveryUrl(payload.recoveryUrl || "");
      setSuccess(
        kind === "generate-link"
          ? t.successLink.replace("{name}", investor.name)
          : t.successRevoke.replace("{name}", investor.name)
      );
    } catch (e) { setError(e instanceof Error ? e.message : t.errGeneric); }
    finally { setBusyId(null); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(recoveryUrl); setCopied(true); }
    catch { setError(t.errCopy); }
  }

  const infoCards = [
    { title: t.cardLinkTitle, body: t.cardLinkBody, icon: KeyRound, color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400" },
    { title: t.cardRevokeTitle, body: t.cardRevokeBody, icon: ShieldOff, color: "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400" },
    { title: t.cardSafeTitle, body: t.cardSafeBody, icon: Link2, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5" dir={dir} lang={language}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <KeyRound className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.title}
            </h1>
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <button
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /> {t.refresh}
        </button>
      </div>

      {/* Info cards */}
      <div className="grid gap-3 md:grid-cols-3">
        {infoCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.title}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex items-center gap-2">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", c.color)}>
                  <Icon className="h-4 w-4" />
                </span>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{c.title}</p>
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{c.body}</p>
            </div>
          );
        })}
      </div>

      {/* JWT banner */}
      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t.bannerJwt}</span>
      </div>

      {/* Search + results */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          {t.searchLabel}
        </label>
        <div className="relative">
          <Search className={cn("pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400", isAr ? "right-3" : "left-3")} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={cn(
              "w-full rounded-lg border border-slate-300 bg-white py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-600 dark:bg-slate-900 dark:text-white",
              isAr ? "pr-9 pl-3" : "pl-9 pr-3"
            )}
          />
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {recoveryUrl && (
          <div className="mt-3 space-y-2 rounded-lg border border-emerald-300 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-950/20">
            <label className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">
              {t.recoveryUrlLabel}
            </label>
            <textarea
              readOnly
              value={recoveryUrl}
              rows={3}
              dir="ltr"
              className="w-full resize-y rounded-md border border-emerald-200 bg-white p-2 text-left text-xs text-slate-800 dark:border-emerald-900/50 dark:bg-slate-900 dark:text-slate-200"
            />
            <button
              onClick={() => void copyLink()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-800"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t.copied : t.copy}
            </button>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">{t.recoveryHint}</p>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" /> {t.loading}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
              <Users className="h-6 w-6 text-slate-400" />
            </div>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t.empty}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <tr className="border-b border-slate-100 dark:border-slate-700">
                  <th className="px-4 py-3 text-start font-medium">{t.thInvestor}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.thId}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.thAccountStatus}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.thActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {filtered.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">{r.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">{r.email || t.noEmail}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300" dir="ltr">
                      {r.publicUserId || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-medium", r.hasAuthAccount ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
                        {r.hasAuthAccount ? t.authOk : t.authMissing}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          disabled={busyId === r.id}
                          onClick={() => void action(r, "generate-link")}
                          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                        >
                          <KeyRound className="h-3.5 w-3.5" /> {t.generateLink}
                        </button>
                        <button
                          disabled={busyId === r.id}
                          onClick={() => void action(r, "revoke-sessions")}
                          className="inline-flex items-center gap-1.5 rounded-md border border-red-300 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/30"
                        >
                          <ShieldOff className="h-3.5 w-3.5" /> {t.revokeSessions}
                        </button>
                        {busyId === r.id && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
                      </div>
                    </td>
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