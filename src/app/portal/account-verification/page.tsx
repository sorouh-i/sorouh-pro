"use client";

import "@/lib/sync-bus";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, ShieldAlert, Clock3, Send, RefreshCw, ArrowRight } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

type Data = { verified: boolean; verifiedAt?: string | null; latestRequest?: any; requests?: any[] };

export default function AccountVerificationPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const [data, setData] = useState<Data | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/account-verification", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok)
        throw new Error(
          json.error || (isAr ? "تعذر تحميل الحالة" : "Failed to load status")
        );
      setData(json);
    } catch (e: any) {
      setError(e.message || (isAr ? "تعذر تحميل الحالة" : "Failed to load status"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    setSending(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/account-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const json = await response.json();
      if (!response.ok)
        throw new Error(
          json.error ||
            (isAr ? "تعذر إرسال الطلب" : "Failed to submit request")
        );
      setSuccess(
        json.alreadyPending
          ? isAr
            ? "لديك طلب قيد المراجعة بالفعل."
            : "You already have a pending request."
          : isAr
            ? "تم إرسال طلب التوثيق بنجاح."
            : "Verification request submitted successfully."
      );
      setReason("");
      await load();
    } catch (e: any) {
      setError(
        e.message || (isAr ? "تعذر إرسال الطلب" : "Failed to submit request")
      );
    } finally {
      setSending(false);
    }
  }

  const status = data?.latestRequest?.status;
  const date = (value?: string | null) =>
    value ? new Date(value).toLocaleString(locale) : "—";

  const statusLabel = (s: string) =>
    s === "pending"
      ? isAr
        ? "قيد المراجعة"
        : "Pending review"
      : s === "approved"
        ? isAr
          ? "مقبول"
          : "Approved"
        : s === "rejected"
          ? isAr
            ? "مرفوض"
            : "Rejected"
          : isAr
            ? "ملغي"
            : "Revoked";

  return (
    <main
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8"
    >
      <Link
        href="/portal/profile"
        className="inline-flex items-center gap-2 text-sm text-ink-tertiary hover:text-ink"
      >
        <ArrowRight className={cn("h-4 w-4", isAr && "rotate-180")} />{" "}
        {isAr ? "العودة إلى الملف الشخصي" : "Back to profile"}
      </Link>

      <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
        {/* Header — SOROUH brand gradient */}
        <div className="bg-gradient-to-r rtl:bg-gradient-to-l from-brand-700 via-brand-600 to-brand-500 p-6 text-on-brand sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-on-brand/15 p-3">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                {isAr ? "توثيق الحساب" : "Account Verification"}
              </h1>
              <p className="mt-1 text-sm text-on-brand/85">
                {isAr
                  ? "طلب اعتماد حسابك من إدارة صروح الاستثمار"
                  : "Request approval of your account from Sorouh Investment management"}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-7">
          {loading ? (
            <div className="py-8 text-center text-ink-tertiary">
              {isAr
                ? "جارٍ تحميل حالة الحساب..."
                : "Loading account status..."}
            </div>
          ) : (
            <div
              className={`flex items-start gap-3 rounded-2xl border p-4 ${
                data?.verified
                  ? "border-brand-500/30 bg-brand-500/10 text-brand-700 dark:text-brand-300"
                  : "border-line bg-surface-muted/40"
              }`}
            >
              {data?.verified ? (
                <ShieldCheck className="mt-1 h-6 w-6 shrink-0" />
              ) : status === "pending" ? (
                <Clock3 className="mt-1 h-6 w-6 shrink-0" />
              ) : (
                <ShieldAlert className="mt-1 h-6 w-6 shrink-0" />
              )}
              <div>
                <p className="font-semibold">
                  {data?.verified
                    ? isAr
                      ? "حسابك موثّق"
                      : "Your account is verified"
                    : status === "pending"
                      ? isAr
                        ? "طلبك قيد المراجعة"
                        : "Your request is under review"
                      : status === "rejected"
                        ? isAr
                          ? "تم رفض الطلب السابق"
                          : "Previous request was rejected"
                        : status === "revoked"
                          ? isAr
                            ? "تم إلغاء التوثيق"
                            : "Verification was revoked"
                          : isAr
                            ? "حسابك غير موثّق"
                            : "Your account is not verified"}
                </p>
                <p className="mt-1 text-sm opacity-80">
                  {data?.verified
                    ? isAr
                      ? `تاريخ التوثيق: ${date(data.verifiedAt)}`
                      : `Verified on: ${date(data.verifiedAt)}`
                    : status === "pending"
                      ? isAr
                        ? `تم إرسال الطلب: ${date(data?.latestRequest?.createdAt)}`
                        : `Request submitted: ${date(data?.latestRequest?.createdAt)}`
                      : status === "rejected"
                        ? isAr
                          ? `سبب الرفض: ${data?.latestRequest?.reviewReason || "لم يذكر سبب"}`
                          : `Rejection reason: ${data?.latestRequest?.reviewReason || "No reason provided"}`
                        : status === "revoked"
                          ? isAr
                            ? `سبب الإلغاء: ${data?.latestRequest?.revocationReason || "لم يذكر سبب"}`
                            : `Revocation reason: ${data?.latestRequest?.revocationReason || "No reason provided"}`
                          : isAr
                            ? "يمكنك إرسال طلب توثيق لمراجعته من الإدارة."
                            : "You can submit a verification request for management review."}
                </p>
              </div>
            </div>
          )}

          {!data?.verified && status !== "pending" && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-ink">
                {isAr
                  ? "ملاحظات إضافية (اختياري)"
                  : "Additional notes (optional)"}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={1000}
                rows={4}
                placeholder={
                  isAr
                    ? "اكتب أي تفاصيل ترغب في توضيحها للإدارة..."
                    : "Write any details you'd like to clarify for management..."
                }
                className="w-full resize-y rounded-xl border border-line-strong bg-surface p-3 text-sm text-ink placeholder:text-ink-muted outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                onClick={submit}
                disabled={sending || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 font-medium text-on-brand transition hover:bg-brand-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />{" "}
                {sending
                  ? isAr
                    ? "جارٍ الإرسال..."
                    : "Sending..."
                  : isAr
                    ? "إرسال طلب التوثيق"
                    : "Submit verification request"}
              </button>
            </div>
          )}

          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-3 py-2 text-sm text-ink-secondary hover:bg-surface-muted disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />{" "}
            {isAr ? "تحديث الحالة" : "Refresh status"}
          </button>

          {error && (
            <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-xl bg-brand-500/10 p-3 text-sm text-brand-600 dark:text-brand-400">
              {success}
            </p>
          )}
        </div>
      </section>

      {data?.requests?.length ? (
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-4 font-semibold text-ink">
            {isAr ? "سجل طلبات التوثيق" : "Verification requests history"}
          </h2>
          <div className="space-y-3">
            {data.requests.map((r: any) => (
              <div key={r.id} className="rounded-xl border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ink">
                    {statusLabel(r.status)}
                  </span>
                  <span className="text-xs text-ink-tertiary">
                    {date(r.createdAt)}
                  </span>
                </div>
                {r.reason && (
                  <p className="mt-2 text-sm text-ink-tertiary">{r.reason}</p>
                )}
                {r.reviewReason && (
                  <p className="mt-2 text-sm text-danger">
                    {isAr ? "سبب الرفض:" : "Rejection reason:"} {r.reviewReason}
                  </p>
                )}
                {r.revocationReason && (
                  <p className="mt-2 text-sm text-warning">
                    {isAr ? "سبب الإلغاء:" : "Revocation reason:"}{" "}
                    {r.revocationReason}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
