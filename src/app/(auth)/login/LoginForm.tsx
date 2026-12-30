"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePreferences } from "@/lib/preferences-context";
import { notifyAuthSessionChanged } from "@/lib/use-live-data";
import translations from "@/lib/auth-translations.json";

type Language = "ar" | "en";

const tr = (
  language: Language,
  key: keyof typeof translations.ar
) => translations[language][key] as string;

function Icon({
  name,
}: {
  name: "user" | "lock" | "eye" | "mail";
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width="27"
      height="27"
      {...common}
      aria-hidden="true"
    >
      {name === "user" && (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.2 3.4-7 8-7s8 2.8 8 7" />
        </>
      )}

      {name === "mail" && (
        <>
          <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
          <path d="m3.5 6 8.5 7 8.5-7" />
        </>
      )}

      {name === "lock" && (
        <>
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
          <circle cx="12" cy="14" r="1" fill="currentColor" />
        </>
      )}

      {name === "eye" && (
        <>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

function InvitationBanner({ language }: { language: Language }) {
  return (
    <header
      className="auth-invitation invite-banner"
      aria-label={tr(language, "bannerWelcome")}
      style={{
        width: "calc(100% - 14px)",
        height: "150px",
        margin: "7px 7px 0",
        position: "relative",
        display: "block",
        overflow: "hidden",
        isolation: "isolate",
        borderRadius: "22px",
        backgroundColor: "rgb(var(--brand-50))",
        backgroundImage: 'url("/invite-banner-original.webp")',
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundSize: "100% 100%",
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.45)",
      }}
    >
      {/* اسم المنصة فقط — العبارة التسويقية محذوفة من البانر */}
      <div
        className="sorouh-welcome-overlay"
        style={{
          position: "absolute",
          zIndex: 3,
          top: "50px",
          bottom: "40px",
          left: "40%",
          right: "19%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          padding: "10px 12px",
          boxSizing: "border-box",
          overflow: "hidden",
          textAlign: "center",
          borderRadius: "15px",
          background:
            "linear-gradient(110deg, rgb(var(--brand-300)) 0%, rgb(var(--surface-subtle)) 48%, rgb(var(--brand-100)) 100%)",
          boxShadow: "0 3px 14px rgba(0,60,48,.12)",
        }}
      >
        <h2
          style={{
            margin: 0,
            color: "rgb(var(--brand-800))",
            fontSize: "clamp(13px, 2.8vw, 20px)",
            lineHeight: 1.4,
            fontWeight: 900,
            overflowWrap: "anywhere",
          }}
        >
          {tr(language, "platformName")}
        </h2>
      </div>
    </header>
  );
}

export function LoginForm() {
  const router = useRouter();
  const { language } = usePreferences();

  const lang: Language = language === "en" ? "en" : "ar";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);

  async function clearPreviousSession() {
    await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setError(null);
    setLoading(true);

    try {
      await clearPreviousSession();

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        keepalive: true,
        body: JSON.stringify({
          identifier: fd.get("identifier"),
          password: fd.get("password"),
        }),
      });

      const text = await res.text();

      let data: {
        error?: string;
        redirect?: string;
        ok?: boolean;
        requires2FA?: boolean;
      } = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        // تجاهل الرد غير الصالح
      }

      if (!res.ok) {
        setError(
          data.error ||
            `${lang === "ar" ? "تعذر تسجيل الدخول" : "Unable to sign in"} (${res.status}). ${
              lang === "ar" ? "حاول مرة أخرى" : "Please try again."
            }`
        );
        return;
      }

      if (data.requires2FA) {
        setError(tr(lang, "twoFactor"));
        return;
      }

      if (
        typeof data.redirect !== "string" ||
        !data.redirect
      ) {
        setError(tr(lang, "errorInvalidResponse"));
        return;
      }

      notifyAuthSessionChanged();
      router.push(data.redirect);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "ar"
            ? "تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى."
            : "Unable to connect to the server. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="auth-card login-card"
      dir={lang === "en" ? "ltr" : "rtl"}
    >
      <InvitationBanner language={lang} />

      <div className="auth-content">
        <div className="auth-heading">
          <h2>{tr(lang, "welcome")}</h2>

          {/* العبارة تظهر هنا مرة واحدة فقط */}
          <h3>{tr(lang, "welcomeTagline")}</h3>

          <h1>{tr(lang, "loginTitle")}</h1>
        </div>

        <form className="auth-form" onSubmit={onSubmit} method="post" action="/login">
          <div className="auth-field">
            <label htmlFor="login-identifier">
              {tr(lang, "loginEmailLabel")}
            </label>

            <div className="auth-input-wrap">
              <span className="field-icon">
                <Icon name="mail" />
              </span>

              <input
                id="login-identifier"
                name="identifier"
                type="text"
                inputMode="text"
                dir="ltr"
                placeholder="you@example.com"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <div className="field-label-row">
              <label htmlFor="login-password">
                {tr(lang, "loginPasswordLabel")}
              </label>

              <Link
                href="/forgot-password"
                className="text-link"
              >
                {tr(lang, "forgotPassword")}
              </Link>
            </div>

            <div className="auth-input-wrap">
              <span className="field-icon">
                <Icon name="lock" />
              </span>

              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder={tr(lang, "loginPlaceholder")}
                autoComplete="current-password"
                minLength={6}
                required
              />

              <button
                type="button"
                className="eye-button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={
                  showPassword
                    ? tr(lang, "hidePassword")
                    : tr(lang, "showPassword")
                }
              >
                <Icon name="eye" />
              </button>
            </div>
          </div>

          {error && (
            <p className="auth-message error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit" disabled={loading || !hydrated}
            className="auth-submit"
          >
            {loading ? (
              <>
                <span className="auth-spinner" />
                <span>{tr(lang, "checking")}</span>
              </>
            ) : (
              <>
                <span>{tr(lang, "signInButton")}</span>
                <span className="submit-arrow">←</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-switch">
          <span>{tr(lang, "dontHaveAccount")}</span>
          <Link href="/signup">
            {tr(lang, "createYourAccount")}
          </Link>
        </div>

        <div className="auth-security">
          <span className="security-icon">
            <Icon name="lock" />
          </span>

          <span>{tr(lang, "dataProtection")}</span>
        </div>
      </div>
    </section>
  );
}