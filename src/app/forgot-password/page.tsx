
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  Mail,
  Send,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function RecoveryArtwork() {
  return (
    <div className="relative mx-auto w-full max-w-[430px]">
      <svg
        viewBox="0 0 460 390"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="envelopeFront" x1="95" y1="185" x2="360" y2="350">
            <stop stopColor="#35A477" />
            <stop offset="1" stopColor="#08765B" />
          </linearGradient>

          <linearGradient id="envelopeBack" x1="100" y1="130" x2="360" y2="250">
            <stop stopColor="#D6F1E5" />
            <stop offset="1" stopColor="#AEE0C9" />
          </linearGradient>

          <linearGradient id="letterGradient" x1="170" y1="120" x2="280" y2="265">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#EBF9F4" />
          </linearGradient>

          <linearGradient id="lockGradient" x1="200" y1="175" x2="250" y2="250">
            <stop stopColor="#0B8F70" />
            <stop offset="1" stopColor="#065E48" />
          </linearGradient>

          <filter id="artShadow" x="20" y="35" width="420" height="350">
            <feGaussianBlur stdDeviation="13" />
          </filter>
        </defs>

        {/* Decorative background */}
        <circle cx="228" cy="190" r="165" fill="#D6F1E5" opacity=".48" />
        <circle cx="225" cy="190" r="130" fill="#F4FBF7" opacity=".85" />

        <circle cx="85" cy="88" r="5" fill="#35A477" />
        <circle cx="380" cy="105" r="7" fill="#AEE0C9" />
        <circle cx="355" cy="305" r="5" fill="#35A477" />
        <circle cx="75" cy="270" r="8" fill="#77C7A3" />

        {/* Floating path */}
        <path
          d="M80 105 C120 70 160 92 160 140 S235 180 280 95"
          stroke="#77C7A3"
          strokeWidth="2.5"
          strokeDasharray="7 9"
          strokeLinecap="round"
        />

        {/* Paper plane */}
        <g transform="translate(274 52) rotate(-10)">
          <path d="M0 20 82 0 53 83 34 51 0 20Z" fill="#08765B" />
          <path d="M0 20 34 51 82 0" fill="#35A477" />
          <path d="M34 51 53 83 62 36" fill="#065E48" />
        </g>

        {/* Shadow */}
        <ellipse
          cx="220"
          cy="335"
          rx="145"
          ry="25"
          fill="#0B8F70"
          opacity=".16"
          filter="url(#artShadow)"
        />

        {/* Envelope rear */}
        <path
          d="M92 145 Q92 130 110 130 H340 Q358 130 358 148 V294 Q358 310 342 310 H108 Q92 310 92 294 V145Z"
          fill="url(#envelopeBack)"
        />

        {/* Letter */}
        <path
          d="M128 104 Q128 92 140 92 H310 Q322 92 322 104 V270 H128 V104Z"
          fill="url(#letterGradient)"
          stroke="#D6F1E5"
          strokeWidth="2"
        />

        <rect x="160" y="120" width="130" height="10" rx="5" fill="#D6F1E5" />
        <rect x="160" y="143" width="108" height="8" rx="4" fill="#EBF9F4" />
        <rect x="160" y="161" width="120" height="8" rx="4" fill="#EBF9F4" />

        {/* Lock */}
        <g>
          <path
            d="M188 198 V183 Q188 157 213 157 Q238 157 238 183 V198"
            stroke="#08765B"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <rect
            x="177"
            y="190"
            width="73"
            height="67"
            rx="13"
            fill="url(#lockGradient)"
          />
          <circle cx="213.5" cy="216" r="9" fill="#D6F1E5" />
          <path d="M213.5 224 V238" stroke="#D6F1E5" strokeWidth="7" strokeLinecap="round" />
        </g>

        {/* Envelope front */}
        <path
          d="M92 184 L225 285 L358 184 V294 Q358 310 342 310 H108 Q92 310 92 294 V184Z"
          fill="url(#envelopeFront)"
        />

        <path
          d="M92 184 L185 245 L225 285 L265 245 L358 184"
          fill="#0B8F70"
          opacity=".6"
        />

        <path
          d="M92 294 L180 228"
          stroke="#D6F1E5"
          strokeWidth="2"
          opacity=".65"
        />

        <path
          d="M358 294 L270 228"
          stroke="#D6F1E5"
          strokeWidth="2"
          opacity=".65"
        />

        {/* Shield */}
        <g transform="translate(315 254)">
          <path
            d="M42 0 L78 14 V43 Q78 70 42 92 Q6 70 6 43 V14 L42 0Z"
            fill="#D6F1E5"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <path
            d="M42 9 L68 20 V43 Q68 62 42 78 Q22 62 22 43 V20 L42 9Z"
            fill="#08765B"
          />
          <path
            d="M29 44 L39 54 L56 35"
            stroke="white"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Small sparkles */}
        <path d="M80 185 V205 M70 195 H90" stroke="#35A477" strokeWidth="3" strokeLinecap="round" />
        <path d="M375 165 V181 M367 173 H383" stroke="#77C7A3" strokeWidth="3" strokeLinecap="round" />
      </svg>

      <div className="mx-auto mt-1 max-w-[310px] text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-4 py-2 text-xs font-semibold text-blue-700 shadow-sm backdrop-blur dark:border-blue-900 dark:bg-slate-900/80 dark:text-blue-300">
          <ShieldCheck className="h-4 w-4" />
          استعادة آمنة ومحمية
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSent(false);

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("أدخل البريد الإلكتروني أولاً.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const redirectTo = `${window.location.origin}/reset-password`;

      const { error: recoveryError } =
        await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo,
        });

      if (recoveryError) {
        throw recoveryError;
      }

      setSent(true);
    } catch (err) {
      console.error("[forgot-password]", err);

      setError(
        "تعذر إرسال رابط الاستعادة حالياً. تحقق من الاتصال وحاول مرة أخرى."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface px-4 py-8 sm:px-6 lg:px-10 dark:bg-surface"
    >
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-36 -top-44 h-[440px] w-[440px] rounded-full bg-blue-200/40 blur-3xl dark:bg-blue-900/20" />
        <div className="absolute -bottom-52 -left-40 h-[500px] w-[500px] rounded-full bg-indigo-200/40 blur-3xl dark:bg-indigo-900/20" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:linear-gradient(to_right,#64748b_1px,transparent_1px),linear-gradient(to_bottom,#64748b_1px,transparent_1px)] [background-size:40px_40px]" />
      </div>

      <section className="relative w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_30px_90px_-35px_rgba(37,99,235,0.22)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
        <div className="grid lg:grid-cols-2">
          {/* Illustration side */}
          <div className="relative hidden min-h-[650px] items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 via-surface-subtle to-brand-100 p-10 lg:flex dark:from-surface dark:via-surface dark:to-surface">
            <div className="absolute right-8 top-8 h-24 w-24 rounded-full border border-brand-200/60 dark:border-brand-800/50" />
            <div className="absolute bottom-8 left-8 h-36 w-36 rounded-full border border-brand-200/50 dark:border-brand-800/40" />

            <div className="relative z-10 w-full">
              <RecoveryArtwork />

              <div className="mx-auto mt-9 max-w-sm text-center">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">
                  حسابك، بأمان دائم
                </h2>
                <p className="mt-2 text-sm leading-7 text-slate-500 dark:text-slate-400">
                  نساعدك على استعادة الوصول إلى حسابك بخطوات
                  بسيطة وآمنة.
                </p>
              </div>

              <div className="mx-auto mt-7 flex max-w-sm items-center justify-center gap-6">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  حماية الحساب
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <LockKeyhole className="h-4 w-4 text-blue-600" />
                  رابط آمن
                </div>
              </div>
            </div>
          </div>

          {/* Form side */}
          <div className="flex min-h-[620px] flex-col justify-center px-6 py-9 sm:px-10 lg:px-14">
            <div className="mx-auto w-full max-w-md">
              {/* Brand */}
              <Link
                href="/login"
                className="mb-10 inline-flex items-center gap-3"
                aria-label="InvestorDesk - تسجيل الدخول"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
                  <TrendingUp className="h-6 w-6" />
                </span>

                <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  InvestorDesk
                </span>
              </Link>

              {sent ? (
                <div className="animate-in fade-in duration-300">
                  <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>

                  <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    تم إرسال الطلب
                  </span>

                  <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    تحقق من بريدك
                  </h1>

                  <p className="mt-4 text-sm leading-7 text-slate-500 dark:text-slate-400">
                    إذا كان البريد مرتبطاً بحساب، فستصلك رسالة
                    تحتوي على رابط آمن لإعادة تعيين كلمة المرور.
                  </p>

                  <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 dark:border-brand-800/50 dark:bg-blue-950/20">
                    <div className="break-all text-sm font-semibold text-slate-800 dark:text-slate-200" dir="ltr">
                      {email.trim()}
                    </div>
                    <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">
                      تحقق من صندوق الوارد، وكذلك مجلد البريد غير المرغوب فيه.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setError("");
                    }}
                    className="mt-6 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    إرسال إلى بريد آخر
                  </button>

                  <Link
                    href="/login"
                    className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-700 dark:text-blue-400"
                  >
                    <ArrowRight className="h-4 w-4" />
                    العودة إلى تسجيل الدخول
                  </Link>
                </div>
              ) : (
                <>
                  {/* Heading */}
                  <div className="mb-8">
                    <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                      استعادة الوصول إلى حسابك
                    </div>

                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-[34px] dark:text-white">
                      نسيت كلمة المرور؟
                    </h1>

                    <div className="mt-3 h-1 w-14 rounded-full bg-blue-600" />

                    <p className="mt-5 text-sm leading-7 text-slate-500 dark:text-slate-400">
                      لا تقلق، أدخل بريدك الإلكتروني وسنرسل إليك
                      رابطاً آمناً لإعادة تعيين كلمة المرور.
                    </p>
                  </div>

                  {/* Form */}
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label
                        htmlFor="recovery-email"
                        className="mb-2.5 block text-sm font-bold text-slate-700 dark:text-slate-200"
                      >
                        البريد الإلكتروني
                      </label>

                      <div className="group relative">
                        <Mail className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition group-focus-within:text-blue-600" />

                        <input
                          id="recovery-email"
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          dir="ltr"
                          placeholder="name@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          disabled={loading}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-4 pr-12 text-left text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                        />
                      </div>

                      <p className="mt-2.5 text-xs leading-6 text-slate-400">
                        استخدم البريد الإلكتروني المرتبط بحسابك.
                      </p>
                    </div>

                    {error && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                      >
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="group flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/25 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          جارٍ إرسال الرابط...
                        </>
                      ) : (
                        <>
                          <span>إرسال رابط الاستعادة</span>
                          <Send className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Divider */}
                  <div className="my-7 flex items-center gap-4">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                    <span className="text-xs text-slate-400">أو</span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                  </div>

                  {/* Back */}
                  <Link
                    href="/login"
                    className="group flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ArrowRight className="h-4 w-4 text-blue-600 transition-transform group-hover:translate-x-1 dark:text-blue-400" />
                    العودة إلى تسجيل الدخول
                  </Link>
                </>
              )}

              {/* Security */}
              <div className="mt-9 flex items-center justify-center gap-2 text-xs text-slate-400">
                <LockKeyhole className="h-4 w-4 text-blue-500" />
                اتصال آمن لحماية حسابك
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
