"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient as createSupabaseBrowserClient } from "@/lib/supabase/client";
import { usePreferences } from "@/lib/preferences-context";

type Language = "ar" | "en";

export default function VerifySignupEmailCode() {
  const router = useRouter();
  const { language } = usePreferences();
  const lang: Language = language === "en" ? "en" : "ar";
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const copy = lang === "ar" ? {
    title: "تحقق من بريدك الإلكتروني",
    description: "أرسلنا رسالة تحتوي على رابط تأكيد ورمز من 6 أرقام. استخدم الرابط أو أدخل الرمز أدناه؛ كلاهما يثبت ملكية البريد نفسه.",
    email: "البريد الإلكتروني",
    code: "رمز التحقق المكوّن من 6 أرقام",
    verify: "تأكيد البريد الإلكتروني",
    resend: "إعادة إرسال رسالة التحقق",
    login: "العودة إلى تسجيل الدخول",
    invalid: "أدخل بريدًا صحيحًا ورمزًا مكوّنًا من 6 أرقام.",
    badCode: "الرمز غير صحيح أو انتهت صلاحيته. تحقق من الرسالة وحاول مجددًا.",
    sent: "إذا كان هناك طلب تسجيل غير مؤكد لهذا البريد، فسيتم إرسال رسالة تحقق جديدة.",
    rate: "تم تجاوز حد إرسال الرسائل. انتظر قليلًا ثم حاول مرة أخرى.",
  } : {
    title: "Verify your email",
    description: "We sent one email containing a confirmation link and a 6-digit code. Use the link or enter the code below; either method verifies the same email address.",
    email: "Email address",
    code: "6-digit verification code",
    verify: "Verify email",
    resend: "Resend verification email",
    login: "Back to sign in",
    invalid: "Enter a valid email and a 6-digit code.",
    badCode: "The code is invalid or expired. Check the email and try again.",
    sent: "If an unconfirmed signup exists for this address, a new verification email will be sent.",
    rate: "Email sending limit reached. Wait a little and try again.",
  };

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(normalizedEmail) || !/^\d{6}$/.test(token)) {
      setError(copy.invalid);
      return;
    }

    setBusy(true);
    const supabase = createSupabaseBrowserClient();
    try {
      const { error: otpError } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token,
        type: "signup",
      });
      if (otpError) {
        setError(/rate.?limit|too many requests/i.test(otpError.message) ? copy.rate : copy.badCode);
        return;
      }

      const response = await fetch("/api/auth/signup/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        await supabase.auth.signOut({ scope: "local" });
        setError(typeof result.error === "string" ? result.error : copy.badCode);
        return;
      }
      router.replace("/signup/verified");
      router.refresh();
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : copy.badCode);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setMessage("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(normalizedEmail)) {
      setError(copy.invalid);
      return;
    }
    setResending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: normalizedEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?flow=email-verification&next=/signup/verified`,
        },
      });
      if (resendError) {
        setError(/rate.?limit|too many requests/i.test(resendError.message) ? copy.rate : resendError.message);
        return;
      }
      setMessage(copy.sent);
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : copy.badCode);
    } finally {
      setResending(false);
    }
  }

  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} style={{ minHeight: "70vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ width: "100%", maxWidth: 520, padding: 28, borderRadius: 20, border: "1px solid rgb(var(--border))", background: "rgb(var(--panel))", boxShadow: "0 12px 40px rgba(15,70,50,.08)" }}>
        <div aria-hidden="true" style={{ fontSize: 44, textAlign: "center", marginBottom: 12 }}>✉️</div>
        <h1 style={{ fontSize: 24, fontWeight: 800, textAlign: "center", margin: "0 0 10px" }}>{copy.title}</h1>
        <p style={{ lineHeight: 1.9, color: "rgb(var(--text-secondary))", textAlign: "center", marginBottom: 22 }}>{copy.description}</p>
        <form onSubmit={verify} style={{ display: "grid", gap: 14 }}>
          <label style={{ display: "grid", gap: 7, fontWeight: 700 }}>
            {copy.email}
            <input type="email" autoComplete="email" required value={email} onChange={(event: ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)} dir="ltr" style={{ width: "100%", minHeight: 46, border: "1px solid rgb(var(--border))", borderRadius: 10, padding: "10px 12px", fontSize: 16 }} />
          </label>
          <label style={{ display: "grid", gap: 7, fontWeight: 700 }}>
            {copy.code}
            <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={token} onChange={(event: ChangeEvent<HTMLInputElement>) => setToken(event.target.value.replace(/\D/g, "").slice(0, 6))} dir="ltr" style={{ width: "100%", minHeight: 54, border: "1px solid rgb(var(--border))", borderRadius: 10, padding: "10px 12px", fontSize: 24, letterSpacing: 8, textAlign: "center", fontWeight: 800 }} />
          </label>
          {error ? <p role="alert" style={{ color: "rgb(var(--danger))", margin: 0 }}>{error}</p> : null}
          {message ? <p role="status" style={{ color: "rgb(var(--brand-600))", margin: 0 }}>{message}</p> : null}
          <button type="submit" disabled={busy || resending} style={{ minHeight: 48, border: 0, borderRadius: 10, background: "rgb(var(--brand-600))", color: "rgb(var(--panel))", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>{busy ? (lang === "ar" ? "جارٍ التحقق..." : "Verifying...") : copy.verify}</button>
          <button type="button" disabled={busy || resending} onClick={resend} style={{ minHeight: 44, border: "1px solid rgb(var(--border))", borderRadius: 10, background: "rgb(var(--surface-subtle))", color: "rgb(var(--brand-600))", fontWeight: 700, cursor: resending ? "wait" : "pointer" }}>{resending ? (lang === "ar" ? "جارٍ الإرسال..." : "Sending...") : copy.resend}</button>
        </form>
        <div style={{ textAlign: "center", marginTop: 18 }}><a href="/login" style={{ color: "rgb(var(--brand-600))", fontWeight: 700 }}>{copy.login}</a></div>
      </section>
    </main>
  );
}
