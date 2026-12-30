"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Loader2 } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";

export default function SuspendedPage() {
  const [reason, setReason] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const { language } = usePreferences();
  const isAr = language === "ar";

  useEffect(() => {
    fetch("/api/auth/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "suspended") {
          setReason(
            d.reason ||
              (isAr
                ? "تم تعليق حسابك من قِبل المدير."
                : "Your account has been suspended by the manager.")
          );
        } else if (d.status === "active") {
          window.location.href = "/portal/dashboard";
        }
      })
      .finally(() => setLoaded(true));
  }, [isAr]);

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="flex min-h-[70vh] items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-danger/30 bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-danger/15 text-danger">
          <Ban className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-ink">
          {isAr ? "حسابك معلّق مؤقتاً" : "Your account is temporarily suspended"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          {isAr
            ? "لا يمكنك الوصول إلى منصة صروح الاستثمار حالياً. يرجى التواصل مع مديرك لإعادة تفعيل الحساب."
            : "You cannot access the Sorouh Investment platform at the moment. Please contact your manager to reactivate your account."}
        </p>
        {reason ? (
          <div className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-start text-sm text-danger">
            <p className="text-xs font-semibold text-danger/90">
              {isAr ? "سبب التعليق:" : "Suspension reason:"}
            </p>
            <p className="mt-1">{reason}</p>
          </div>
        ) : loaded ? (
          <p className="mt-4 text-xs text-ink-muted">
            {isAr
              ? "لم يتم العثور على سبب محدد."
              : "No specific reason was found."}
          </p>
        ) : (
          <div className="mt-4 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-ink-muted" />
          </div>
        )}
        <div className="mt-6">
          <Link
            href="/login"
            className="text-sm font-medium text-danger hover:underline"
          >
            {isAr ? "العودة لتسجيل الدخول" : "Back to sign in"}
          </Link>
        </div>
      </div>
    </div>
  );
}
