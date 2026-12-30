"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type VerificationState = "checking" | "verified" | "failed";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [verification, setVerification] =
    useState<VerificationState>("checking");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function verifyRecoveryLink() {
      try {
        const supabase = createClient();

        const params = new URLSearchParams(window.location.search);
        const tokenHash = params.get("token_hash");
        const type = params.get("type");
        const code = params.get("code");
        const urlError = params.get("error_description");

        if (urlError) {
          throw new Error(
            "رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً."
          );
        }

        // الطريقة الأولى: token_hash
        if (tokenHash && type === "recovery") {
          const { error: verifyError } =
            await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type: "recovery",
            });

          if (verifyError) {
            throw new Error(
              "رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً."
            );
          }
        }
        // الطريقة الثانية: PKCE code
        else if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);

          if (exchangeError) {
            throw new Error(
              "تعذر التحقق من رابط الاستعادة. اطلب رابطاً جديداً."
            );
          }
        }
        // الطريقة الثالثة: الجلسة التي تم إنشاؤها من الرابط
        else {
          const { data, error: sessionError } =
            await supabase.auth.getSession();

          if (sessionError || !data.session?.user) {
            throw new Error(
              "رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً."
            );
          }
        }

        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError || !userData.user) {
          throw new Error(
            "تعذر تأكيد الحساب. اطلب رابط استعادة جديداً."
          );
        }

        if (cancelled) return;

        setVerification("verified");

        // إزالة الرمز من العنوان بعد التحقق
        window.history.replaceState(
          null,
          "",
          "/reset-password"
        );
      } catch (err) {
        if (cancelled) return;

        setVerification("failed");

        setError(
          err instanceof Error
            ? err.message
            : "تعذر التحقق من رابط الاستعادة."
        );
      }
    }

    void verifyRecoveryLink();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("يجب أن تكون كلمة المرور 8 أحرف على الأقل.");
      return;
    }

    if (password.length > 256) {
      setError("كلمة المرور طويلة جداً.");
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }

    setBusy(true);

    try {
      const res = await fetch("/api/auth/recovery-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data.error || "تعذر تحديث كلمة المرور. حاول مرة أخرى."
        );
      }

      await createClient().auth
        .signOut({ scope: "local" })
        .catch(() => undefined);

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء تغيير كلمة المرور."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950"
    >
      <section className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 px-7 py-9 text-white">
          <div className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-16 -right-10 h-40 w-40 rounded-full bg-emerald-300/10 blur-2xl" />

          <div className="relative">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur">
              <KeyRound className="h-7 w-7" />
            </div>

            <p className="mb-2 text-sm font-medium text-emerald-100">
              حماية حسابك
            </p>

            <h1 className="text-2xl font-bold">
              تعيين كلمة مرور جديدة
            </h1>

            <p className="mt-3 text-sm leading-7 text-emerald-50/90">
              اختر كلمة مرور قوية لحسابك في InvestorDesk.
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8">
          {verification === "checking" && (
            <div className="flex flex-col items-center justify-center gap-4 py-8 text-slate-500 dark:text-slate-400">
              <Loader2 className="h-9 w-9 animate-spin text-emerald-600" />

              <p className="text-sm">
                جارٍ التحقق من رابط الاستعادة...
              </p>
            </div>
          )}

          {verification === "failed" && (
            <div className="space-y-5">
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                {error}
              </div>

              <Link
                href="/forgot-password"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700"
              >
                طلب رابط جديد
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/login"
                className="flex items-center justify-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-700 dark:text-slate-400"
              >
                <ArrowRight className="h-4 w-4" />
                العودة لتسجيل الدخول
              </Link>
            </div>
          )}

          {verification === "verified" && !success && (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Password */}
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  كلمة المرور الجديدة
                </label>

                <div className="relative">
                  <KeyRound className="absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    maxLength={256}
                    required
                    disabled={busy}
                    placeholder="8 أحرف على الأقل"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-11 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={
                      showPassword
                        ? "إخفاء كلمة المرور"
                        : "إظهار كلمة المرور"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  استخدم 8 أحرف على الأقل.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  تأكيد كلمة المرور
                </label>

                <div className="relative">
                  <KeyRound className="absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                  <input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={busy}
                    placeholder="أعد إدخال كلمة المرور"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-11 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={
                      showConfirm
                        ? "إخفاء كلمة المرور"
                        : "إظهار كلمة المرور"
                    }
                  >
                    {showConfirm ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/15 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    جارٍ تحديث كلمة المرور...
                  </>
                ) : (
                  <>
                    حفظ كلمة المرور الجديدة
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {success && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                تم تحديث كلمة المرور بنجاح
              </h2>

              <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
                يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة.
              </p>

              <button
                type="button"
                onClick={() => router.replace("/login?password_reset=success")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                الانتقال إلى تسجيل الدخول
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            استعادة آمنة لحساب InvestorDesk
          </div>
        </div>
      </section>
    </main>
  );
}