"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePreferences } from "@/lib/preferences-context";
import translations from "@/lib/auth-translations.json";
import { createClient as createSupabaseBrowserClient } from "@/lib/supabase/client";

type SignupFormProps = { ownerName: string };
type SignupResponse = {
  error?: string;
  redirect?: string;
  ok?: boolean;
  publicUserId?: string;
};
type Language = "ar" | "en";

const tr = (
  language: Language,
  key: keyof typeof translations.ar,
  vars?: Record<string, string>
) => {
  let value = translations[language][key] as string;
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.replace(`{{${name}}}`, replacement);
    }
  }
  return value;
};

const serverErrorTranslations: Record<string, string> = {
  "البريد الإلكتروني مستخدم بالفعل":
    "This email address is already in use.",
  "هذا البريد الإلكتروني مسجل بالفعل":
    "This email address is already registered.",
  "الحساب موجود بالفعل": "An account already exists.",
  "رابط الدعوة غير صالح أو منتهي":
    "The invitation link is invalid or expired.",
  "الدعوة غير صالحة أو منتهية":
    "The invitation is invalid or expired.",
};

function translateServerError(message: string, language: Language) {
  if (language === "ar") return message;
  return serverErrorTranslations[message] ?? message;
}

function Icon({ name }: { name: "user" | "lock" | "eye" | "mail" }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg viewBox="0 0 24 24" width="24" height="24" {...common} aria-hidden="true">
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
      {/* اسم المنصة فقط — تم حذف العبارة المتكررة */}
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

function StrengthMeter({
  password,
  language,
}: {
  password: string;
  language: Language;
}) {
  const checks = [
    password.length >= 8,
    /[A-Z\u0600-\u06FF]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9\u0600-\u06FF]/.test(password),
  ];

  const score = checks.filter(Boolean).length;

  const label = !password
    ? ""
    : score <= 1
      ? tr(language, "weak")
      : score === 2
        ? tr(language, "medium")
        : score === 3
          ? tr(language, "good")
          : tr(language, "strong");

  return (
    <div className="strength-row" aria-live="polite">
      <div
        className="strength-bars"
        aria-label={`${tr(language, "passwordStrength")} ${score} ${language === "ar" ? "من" : "of"} 4`}
      >
        {checks.map((passed, index) => (
          <span
            key={index}
            className={`strength-bar ${passed ? "active" : ""}`}
          />
        ))}
      </div>

      <div className="strength-label">
        {password && (
          <>
            <span className={`strength-check ${score === 4 ? "complete" : ""}`}>
              ✓
            </span>
            <span>
              {tr(language, "passwordStrength")}: <strong>{label}</strong>
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export function SignupForm({ ownerName }: SignupFormProps) {
  const router = useRouter();
  const { language } = usePreferences();

  const lang: Language = language === "en" ? "en" : "ar";

  const submitLock = useRef(false);

  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [publicUserId, setPublicUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    setInviteEmail(params.get("email") || "");
    setAccessToken(params.get("accessToken") || "");
    setPublicUserId(params.get("user") || "");
    setInitialized(true);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!initialized || submitLock.current) return;

    submitLock.current = true;
    setError(null);
    setLoading(true);

    try {
      const form = e.currentTarget;
      const fd = new FormData(form);
      const params = new URLSearchParams(window.location.search);

      const currentAccessToken =
        params.get("accessToken")?.trim() || accessToken;

      const currentInviteToken = params.get("token")?.trim() || "";

      const isActivation = Boolean(currentAccessToken);

      let endpoint: string;
      let payload: Record<string, string>;

      if (isActivation) {
        const submittedUserId = String(fd.get("publicUserId") || "").trim();
        const submittedPassword = String(fd.get("password") || "");

        if (!submittedUserId) {
          setError(tr(lang, "errorInvestorIdMissing"));
          return;
        }

        if (!/^\d{10}$/.test(submittedUserId)) {
          setError(tr(lang, "errorInvestorIdFormat"));
          return;
        }

        if (!currentAccessToken) {
          setError(tr(lang, "errorActivationLink"));
          return;
        }

        if (submittedPassword.length < 8) {
          setError(tr(lang, "errorPassword8"));
          return;
        }

        endpoint = "/api/investors/access/accept";

        payload = {
          publicUserId: submittedUserId,
          email: inviteEmail.trim().toLowerCase(),
          password: submittedPassword,
          accessToken: currentAccessToken,
        };
      } else {
        const name = String(fd.get("name") || "").trim();
        const email = String(fd.get("email") || "").trim().toLowerCase();
        const submittedPassword = String(fd.get("password") || "");

        if (!name) {
          setError(tr(lang, "errorFullName"));
          return;
        }

        if (!email) {
          setError(tr(lang, "errorEmail"));
          return;
        }

        if (
          submittedPassword.length < 6 ||
          submittedPassword.length > 256
        ) {
          setError(tr(lang, "errorPasswordLength"));
          return;
        }

        if (!currentInviteToken) {
          const emailValidation = await fetch("/api/auth/email/validate", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          const validationData = await emailValidation.json().catch(() => ({}));
          if (!emailValidation.ok) {
            setError(validationData.error || "البريد الإلكتروني غير صحيح أو لا يستقبل الرسائل.");
            return;
          }
          const supabase = createSupabaseBrowserClient();
          const { data: signupData, error: signupError } = await supabase.auth.signUp({
            email, password: submittedPassword,
            options: {
              data: { name },
              emailRedirectTo: `${window.location.origin}/auth/callback?flow=email-verification&next=/signup/verified`,
            },
          });
          if (signupError || !signupData.user?.id) {
            setError(signupError?.message || "تعذر إنشاء حساب التحقق في Supabase.");
            return;
          }
          endpoint = "/api/auth/signup";
          payload = { name, email, password: submittedPassword, inviteToken: "", supabaseUserId: signupData.user.id };
        } else {
          endpoint = "/api/auth/signup";
          payload = { name, email, password: submittedPassword, inviteToken: currentInviteToken };
        }
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const responseText = await res.text();

      let data: SignupResponse = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        setError(
          data.error
            ? translateServerError(data.error, lang)
            : tr(lang, "errorRequest", { status: String(res.status) })
        );
        return;
      }

      if (
        typeof data.redirect !== "string" ||
        !data.redirect.trim()
      ) {
        setError(tr(lang, "errorInvalidResponseRedirect"));
        return;
      }

      router.push(data.redirect);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr(lang, "errorConnection")
      );
    } finally {
      submitLock.current = false;
      setLoading(false);
    }
  }

  const isActivation = Boolean(accessToken);

  return (
    <section
      className="auth-card signup-card"
      dir={lang === "en" ? "ltr" : "rtl"}
    >
      <InvitationBanner language={lang} />

      <div className="auth-content signup-content">
        <div className="auth-heading">
          <h1>
            {isActivation
              ? tr(lang, "activationTitle")
              : tr(lang, "createAccount")}
          </h1>

          <p>
            {isActivation
              ? tr(lang, "activationDescription")
              : tr(lang, "createAccountDescription")}
          </p>
        </div>

        <form className="auth-form" onSubmit={onSubmit}>
          {!isActivation && (
            <div className="auth-field">
              <label htmlFor="signup-name">{tr(lang, "fullName")}</label>

              <div className="auth-input-wrap">
                <span className="field-icon">
                  <Icon name="user" />
                </span>

                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  placeholder={tr(lang, "enterFullName")}
                  autoComplete="name"
                  maxLength={120}
                  required
                  disabled={loading || !initialized}
                />
              </div>
            </div>
          )}

          {isActivation && (
            <div className="auth-field">
              <label htmlFor="signup-user-id">{tr(lang, "investorId")}</label>

              <div
                className="auth-input-wrap"
                style={{
                  background: "rgb(var(--surface))",
                  borderColor: "rgb(var(--border))",
                }}
              >
                <span className="field-icon">
                  <Icon name="user" />
                </span>

                <input
                  id="signup-user-id"
                  name="publicUserId"
                  type="text"
                  dir="ltr"
                  inputMode="numeric"
                  pattern="\d{10}"
                  maxLength={10}
                  value={publicUserId}
                  readOnly
                  required
                  disabled={!initialized}
                  autoComplete="off"
                />
              </div>
            </div>
          )}

          {!isActivation && (
            <div className="auth-field">
              <label htmlFor="signup-email">{tr(lang, "emailAddress")}</label>

              <div className="auth-input-wrap">
                <span className="field-icon">
                  <Icon name="mail" />
                </span>

                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  dir="ltr"
                  required
                  disabled={loading || !initialized}
                />
              </div>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="signup-password">
              {isActivation
                ? tr(lang, "newPassword")
                : tr(lang, "password")}
            </label>

            <div className="auth-input-wrap">
              <span className="field-icon">
                <Icon name="lock" />
              </span>

              <input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder={
                  isActivation
                    ? tr(lang, "passwordAtLeast8")
                    : tr(lang, "passwordAtLeast6")
                }
                autoComplete="new-password"
                minLength={isActivation ? 8 : 6}
                maxLength={256}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading || !initialized}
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
                aria-pressed={showPassword}
                disabled={loading}
              >
                <Icon name="eye" />
              </button>
            </div>

            <StrengthMeter password={password} language={lang} />
          </div>

          {error && (
            <p
              className="auth-message error"
              role="alert"
              aria-live="assertive"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading || !initialized}
          >
            {loading ? (
              <>
                <span className="auth-spinner" />
                <span>{tr(lang, "submitting")}</span>
              </>
            ) : (
              <>
                <span>
                  {isActivation
                    ? tr(lang, "activating")
                    : tr(lang, "creating")}
                </span>

                <span className="submit-user">
                  <Icon name="user" />
                  <b>+</b>
                </span>
              </>
            )}
          </button>
        </form>

        <div className="auth-switch">
          <span>{tr(lang, "alreadyHaveAccount")}</span>
          <Link href="/login">{tr(lang, "signIn")}</Link>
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