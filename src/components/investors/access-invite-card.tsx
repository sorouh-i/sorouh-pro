// components/investors/access-invite-card.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type AccessInviteResponse = {
  url?: string;
  link?: string;
  inviteUrl?: string;
  accessUrl?: string;
  signupUrl?: string;
  accessToken?: string;
  token?: string;
  expiresAt?: string;
  message?: string;
  error?: string;
};

type Props = {
  investorId: string;
  /** رابط أولي جاهز إن كان متوفرًا من السيرفر (اختياري) */
  initialUrl?: string | null;
  /** تاريخ انتهاء الصلاحية إن كان متوفرًا (اختياري) */
  initialExpiresAt?: string | null;
};

function extractUrl(data: AccessInviteResponse, baseUrl: string): string | null {
  const direct =
    data.url ??
    data.link ??
    data.inviteUrl ??
    data.accessUrl ??
    data.signupUrl ??
    null;
  if (direct) return direct;

  const token = data.accessToken ?? data.token ?? null;
  if (!token) return null;

  // نستخدم نفس شكل الرابط المستخدم في المنصة
  return `${baseUrl}/signup?accessToken=${encodeURIComponent(token)}`;
}

function formatDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function AccessInviteCard({
  investorId,
  initialUrl = null,
  initialExpiresAt = null,
}: Props) {
  const [url, setUrl] = useState<string | null>(initialUrl);
  const [expiresAt, setExpiresAt] = useState<string | null>(initialExpiresAt);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const generate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/investors/${investorId}/access-invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      const text = await res.text();
      let data: AccessInviteResponse = {};
      try {
        data = text ? (JSON.parse(text) as AccessInviteResponse) : {};
      } catch {
        // جسم غير JSON
      }

      if (!res.ok) {
        setError(
          data.error ||
            `تعذر إنشاء الرابط (رمز ${res.status}). حاول مرة أخرى.`
        );
        return;
      }

      const baseUrl =
        typeof window !== "undefined"
          ? window.location.origin
          : process.env.NEXT_PUBLIC_APP_URL ?? "";

      const finalUrl = extractUrl(data, baseUrl);
      if (!finalUrl) {
        setError("لم يتم إرجاع رابط من الخادم. تحقق من استجابة الـ API.");
        return;
      }

      setUrl(finalUrl);
      setExpiresAt(data.expiresAt ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر الاتصال بالخادم. تحقق من اتصالك."
      );
    } finally {
      setLoading(false);
    }
  }, [investorId]);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError("تعذر النسخ. انسخ الرابط يدويًا.");
    }
  }

  const formattedExpiry = formatDate(expiresAt);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            رابط دخول المستثمر
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            استخدم هذا الرابط لدعوة المستثمر لتفعيل حسابه. يمكنك إعادة إنشائه في
            حال فُقد الرابط السابق أو انتهت صلاحيته.
          </p>
        </div>
        <Button
          type="button"
          onClick={generate}
          disabled={loading}
          variant={url ? "outline" : undefined}
        >
          {loading
            ? "جارٍ الإنشاء..."
            : url
            ? "إعادة إنشاء الرابط"
            : "إنشاء رابط الدعوة"}
        </Button>
      </div>

      {url && (
        <div className="mt-4 space-y-2">
          <label className="text-xs font-medium text-slate-600">
            الرابط الحالي
          </label>
          <div className="flex items-stretch gap-2">
            <input
              readOnly
              value={url}
              dir="ltr"
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700"
            />
            <Button type="button" variant="outline" onClick={copy}>
              {copied ? "تم النسخ ✓" : "نسخ"}
            </Button>
          </div>
          {formattedExpiry && (
            <p className="text-xs text-slate-500">
              صالح حتى: <span className="font-medium">{formattedExpiry}</span>
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
