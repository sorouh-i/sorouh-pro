"use client";

import { useState } from "react";
import { X, Copy, CheckCircle2, ExternalLink, Loader2, UserPlus, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DemoInvestor } from "@/lib/demo-data";
import { usePreferences } from "@/lib/preferences-context";

type Props = {
  onClose: () => void;
  onAdd?: (inv: DemoInvestor) => void;
};

type Created = {
  id: string;
  name: string;
  inviteUrl: string | null;
  expiresAt: string | null;
};

const dict = {
  ar: {
    nameRequired: "الاسم والبريد مطلوبان",
    invalidEmail: "البريد الإلكتروني غير صالح",
    createFail: "تعذر إنشاء المستثمر",
    noId: "لم يُعد الخادم معرّف المستثمر",
    inviteFail: "تم إنشاء المستثمر، لكن تعذر إصدار الرابط",
    unknownError: "خطأ غير معروف",
    connError: "تعذر الاتصال بالخادم",
    createdTitle: "تم إنشاء المستثمر",
    createdBodyPrefix: "تم إنشاء حساب",
    createdBodySuffix: "بنجاح.",
    inviteLabel: "رابط دعوة الدخول",
    copy: "نسخ",
    copied: "تم النسخ ✓",
    validUntil: "صالح حتى:",
    linkHint: "إن فُقد الرابط لاحقًا، يمكنك إعادة إنشائه من صفحة تفاصيل المستثمر.",
    noInvite: "تم إنشاء المستثمر، لكن رابط الدعوة لم يُصدَر. افتح صفحة المستثمر لإعادة المحاولة.",
    close: "إغلاق",
    investorPage: "صفحة المستثمر",
    newInvestor: "إضافة مستثمر جديد",
    subtitle: "أضف مستثمرًا وأنشئ رابط دعوة فوريًا.",
    nameLabel: "الاسم الكامل *",
    emailLabel: "البريد الإلكتروني *",
    phoneLabel: "رقم الجوال",
    phonePh: "+966...",
    initialLabel: "المبلغ الأولي (اختياري)",
    initialPh: "0",
    currencyLabel: "عملة رأس المال",
    currencyHint: "هذه هي العملة التي ستظهر للمستثمر عند دخوله للمنصة.",
    noteLabel: "ملاحظات",
    durationLabel: "صلاحية رابط الدعوة",
    cancel: "إلغاء",
    creating: "جارٍ الإنشاء...",
    createAndInvite: "إضافة وإنشاء الرابط",
    duration_h: "ساعة واحدة",
    duration_1d: "24 ساعة",
    duration_3d: "3 أيام",
    duration_7d: "7 أيام",
    duration_30d: "30 يوماً",
    duration_never: "بدون انتهاء",
    notJoinedYet: "لم ينضم بعد",
  },
  en: {
    nameRequired: "Name and email are required",
    invalidEmail: "Invalid email address",
    createFail: "Failed to create investor",
    noId: "Server did not return an investor ID",
    inviteFail: "Investor created, but invite link could not be issued",
    unknownError: "Unknown error",
    connError: "Could not connect to the server",
    createdTitle: "Investor created",
    createdBodyPrefix: "Account for",
    createdBodySuffix: "was created successfully.",
    inviteLabel: "Access invite link",
    copy: "Copy",
    copied: "Copied ✓",
    validUntil: "Valid until:",
    linkHint: "If the link is lost later, you can re-issue it from the investor details page.",
    noInvite: "Investor was created, but the invite link was not issued. Open the investor page to retry.",
    close: "Close",
    investorPage: "Investor page",
    newInvestor: "Add new investor",
    subtitle: "Add an investor and issue an invite link instantly.",
    nameLabel: "Full name *",
    emailLabel: "Email address *",
    phoneLabel: "Mobile number",
    phonePh: "+966...",
    initialLabel: "Initial amount (optional)",
    initialPh: "0",
    currencyLabel: "Capital currency",
    currencyHint: "This is the currency shown to the investor when they sign in.",
    noteLabel: "Notes",
    durationLabel: "Invite link validity",
    cancel: "Cancel",
    creating: "Creating...",
    createAndInvite: "Add & create link",
    duration_h: "1 hour",
    duration_1d: "24 hours",
    duration_3d: "3 days",
    duration_7d: "7 days",
    duration_30d: "30 days",
    duration_never: "Never expires",
    notJoinedYet: "Not joined yet",
  },
} as const;

const CURRENCY_OPTIONS = [
  { code: "SAR", ar: "ريال سعودي (SAR)", en: "Saudi Riyal (SAR)" },
  { code: "USD", ar: "دولار أمريكي (USD)", en: "US Dollar (USD)" },
  { code: "EUR", ar: "يورو (EUR)", en: "Euro (EUR)" },
  { code: "AED", ar: "درهم إماراتي (AED)", en: "UAE Dirham (AED)" },
] as const;

const DURATION_OPTIONS = [
  { value: "1h", key: "duration_h" },
  { value: "1d", key: "duration_1d" },
  { value: "3d", key: "duration_3d" },
  { value: "7d", key: "duration_7d" },
  { value: "30d", key: "duration_30d" },
  { value: "never", key: "duration_never" },
] as const;

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

export function AddInvestorModal({ onClose, onAdd }: Props) {
  const router = useRouter();
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [initial, setInitial] = useState("");
  const [note, setNote] = useState("");
  const [currency, setCurrency] = useState("SAR");
  const [duration, setDuration] = useState("7d");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim()) return setError(t.nameRequired);
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t.invalidEmail);

    setLoading(true);
    try {
      const createRes = await fetch("/api/investors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          initialCapital: initial ? Number(initial) : 0,
          note: note.trim() || undefined,
          currency,
        }),
      });

      const createText = await createRes.text();
      let createData: any = {};
      try { createData = createText ? JSON.parse(createText) : {}; } catch {}

      if (!createRes.ok) {
        return setError(createData.error || `${t.createFail} (${createRes.status})`);
      }

      const investorId: string | undefined = createData?.investor?.id ?? createData?.id;
      if (!investorId) return setError(t.noId);

      onAdd?.({
        id: investorId,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        status: "pending",
        balance: initial ? Number(initial) : 0,
        totalProfits: 0,
        joinedAt: new Date().toISOString().slice(0, 10),
        lastActivity: t.notJoinedYet,
        kycStatus: "not_required",
      });

      const inviteRes = await fetch(`/api/investors/${investorId}/access-invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ duration }),
      });

      const inviteText = await inviteRes.text();
      let inviteData: any = {};
      try { inviteData = inviteText ? JSON.parse(inviteText) : {}; } catch {}

      if (!inviteRes.ok || !inviteData?.inviteUrl) {
        setCreated({ id: investorId, name: name.trim(), inviteUrl: null, expiresAt: null });
        return setError(`${t.inviteFail}: ${inviteData?.error || t.unknownError}`);
      }

      const fullUrl = `${window.location.origin}${inviteData.inviteUrl}`;
      setCreated({ id: investorId, name: name.trim(), inviteUrl: fullUrl, expiresAt: inviteData.expiresAt ?? null });

      try {
        await navigator.clipboard.writeText(fullUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {}
    } catch (err) {
      setError(err instanceof Error ? err.message : t.connError);
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!created?.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(created.inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  function goToInvestor() {
    if (!created?.id) return;
    router.push(`/app/investors/${created.id}`);
    onClose();
  }

  /* ── Success state ── */
  if (created) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" dir={dir}>
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.createdTitle}</h2>
            </div>
            <button onClick={onClose} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white" aria-label={t.close}>
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4 p-6">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.createdBodyPrefix} <strong className="text-slate-900 dark:text-white">{created.name}</strong> {t.createdBodySuffix}
            </p>

            {created.inviteUrl ? (
              <div className="space-y-3">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">{t.inviteLabel}</label>
                <div className="flex items-stretch gap-2">
                  <input
                    readOnly
                    value={created.inviteUrl}
                    dir="ltr"
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  />
                  <Button type="button" variant="outline" onClick={copy} className="shrink-0">
                    {copied ? t.copied : (<><Copy className="h-4 w-4" /> {t.copy}</>)}
                  </Button>
                </div>
                {created.expiresAt && (
                  <p className="text-xs text-slate-500">
                    {t.validUntil}{" "}
                    {new Date(created.expiresAt).toLocaleString(isAr ? "ar-SA" : "en-US", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.linkHint}</p>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{t.noInvite}</span>
              </div>
            )}

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
            <Button variant="outline" onClick={onClose}>{t.close}</Button>
            <Button onClick={goToInvestor}>
              <ExternalLink className="h-4 w-4" /> {t.investorPage}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  /* ── Form state ── */
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" dir={dir}>
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.newInvestor}</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.subtitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white" aria-label={t.close}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="space-y-4 p-6">
            {/* Basic */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{t.nameLabel}</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{t.emailLabel}</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" className={`${inputCls} text-left`} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{t.phoneLabel}</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t.phonePh} dir="ltr" className={`${inputCls} text-left`} />
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-700" />

            {/* Investment */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{t.initialLabel}</label>
                <input type="number" min={0} value={initial} onChange={(e) => setInitial(e.target.value)} placeholder={t.initialPh} className={inputCls} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{t.currencyLabel}</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls}>
                  {CURRENCY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>{isAr ? c.ar : c.en}</option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{t.currencyHint}</p>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{t.noteLabel}</label>
                <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-700" />

            {/* Invite */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{t.durationLabel}</label>
              <select value={duration} onChange={(e) => setDuration(e.target.value)} className={inputCls}>
                {DURATION_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value}>{t[d.key]}</option>
                ))}
              </select>
            </div>

            {error && (
              <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>{t.cancel}</Button>
            <Button type="submit" disabled={loading}>
              {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> {t.creating}</>) : t.createAndInvite}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}