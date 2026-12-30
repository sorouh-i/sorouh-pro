import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "InvestPro | حساب المستثمر",
  description: "تسجيل الدخول وإنشاء حساب جديد لإدارة استثماراتك",
};

export default function AuthLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <main className="invest-auth" dir="rtl" lang="ar">
      <div className="auth-background-glow" aria-hidden="true" />
      <div className="auth-background-grid" aria-hidden="true" />

      {children}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap');

        .invest-auth {
          --green: rgb(var(--brand-300));
          --green-dark: rgb(var(--brand-500));
          --green-deep: rgb(var(--brand-800));
          --green-light: rgb(var(--brand-50));
          --green-pale: rgb(var(--surface-subtle));
          --auth-text: rgb(var(--text));
          --auth-page: rgb(var(--surface));
          --auth-card: rgb(var(--panel));
          --auth-panel: rgb(var(--surface-subtle));
          --auth-field: rgb(var(--surface-muted));
          --auth-secondary: rgb(var(--text-secondary));
          --auth-tertiary: rgb(var(--text-tertiary));
          --auth-border: rgb(var(--border));

          position: relative;
          isolation: isolate;
          display: flex;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
          width: 100%;
          min-height: 100vh;
          padding: 42px 20px;
          overflow: hidden;

          background:
            radial-gradient(
              ellipse at 8% 12%,
              rgba(0, 132, 105, .10),
              transparent 35%
            ),
            radial-gradient(
              ellipse at 95% 85%,
              rgba(43, 184, 139, .09),
              transparent 34%
            ),
            var(--auth-page);

          color: var(--auth-text);
          font-family: 'Cairo', Tahoma, Arial, sans-serif;
          direction: rtl;
        }

        .invest-auth *,
        .invest-auth *::before,
        .invest-auth *::after {
          box-sizing: border-box;
        }

        .auth-background-glow {
          position: absolute;
          z-index: -1;
          width: 520px;
          height: 520px;
          top: -250px;
          right: -160px;
          border-radius: 50%;
          background: rgba(16, 185, 129, .10);
          filter: blur(85px);
          pointer-events: none;
        }

        .auth-background-grid {
          position: absolute;
          z-index: -1;
          inset: 0;
          opacity: .13;
          pointer-events: none;
          background-image:
            linear-gradient(rgba(4, 120, 87, .07) 1px, transparent 1px),
            linear-gradient(90deg, rgba(4, 120, 87, .07) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: linear-gradient(to bottom, black, transparent 85%);
        }

        /* البطاقة الرئيسية */

        .auth-card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 650px;
          margin: auto;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,.95);
          border-radius: 30px;
          background: var(--auth-card);
          border-color: var(--auth-border);
          box-shadow:
            0 24px 70px rgba(20, 67, 55, .10),
            0 4px 16px rgba(20, 67, 55, .045);
          animation: auth-appear .55s ease both;
        }

        @keyframes auth-appear {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* بطاقة الدعوة */

        .auth-invitation {
          position: relative;
          display: grid;
          grid-template-columns: 150px 1fr 85px;
          align-items: center;
          min-height: 155px;
          margin: 15px 15px 0;
          padding: 15px 25px;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,.65);
          border-radius: 23px;

          background:
            radial-gradient(ellipse at 12% 20%, rgba(255,255,255,.75), transparent 38%),
            radial-gradient(ellipse at 80% 30%, rgba(255,255,255,.35), transparent 45%),
            linear-gradient(115deg, #006453 0%, #087B66 23%, #C8EDE0 65%, #F3FBF7 100%);

          box-shadow:
            inset 0 1px 2px rgba(255,255,255,.8),
            0 8px 22px rgba(0,90,70,.08);
        }

        .auth-invitation::before {
          content: "";
          position: absolute;
          width: 260px;
          height: 260px;
          left: -100px;
          top: -160px;
          border: 1px solid rgba(255,255,255,.20);
          border-radius: 50%;
          box-shadow:
            0 0 0 25px rgba(255,255,255,.035),
            0 0 0 55px rgba(255,255,255,.025);
        }

        .auth-invitation::after {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 13px;
          background: linear-gradient(180deg, rgba(255,255,255,.35), transparent);
        }

        .invitation-gift {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 0;
        }

        .gift-artwork {
          display: block;
          width: 100%;
          max-width: 155px;
          height: auto;
          overflow: visible;
          filter:
            drop-shadow(0 12px 9px rgba(0,35,29,.22))
            drop-shadow(0 3px 2px rgba(0,0,0,.08));
        }

        .invitation-copy {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
          min-width: 0;
          padding-right: 8px;
        }

        .invitation-copy span {
          color: var(--green-dark);
          font-size: 17px;
          font-weight: 800;
        }

        .invitation-copy strong {
          color: #111827;
          font-size: 26px;
          font-weight: 900;
          line-height: 1.5;
        }

        .invitation-user {
          position: relative;
          z-index: 1;
          display: grid;
          place-items: center;
          width: 68px;
          height: 68px;
          border: 1px solid rgba(255,255,255,.55);
          border-radius: 50%;
          background: rgba(224,247,238,.9);
          color: var(--green-dark);
          box-shadow: 0 5px 18px rgba(0,100,75,.06);
        }

        .invitation-user svg {
          width: 37px;
          height: 37px;
        }

        /* واجهة تسجيل الدخول */

        .auth-hero {
          position: relative;
          display: flex;
          align-items: center;
          min-height: 190px;
          margin: 15px 15px 0;
          padding: 26px 30px;
          overflow: hidden;
          border-radius: 23px;
        }

        .login-hero {
          background:
            radial-gradient(circle at 85% 15%, rgba(255,255,255,.19), transparent 30%),
            linear-gradient(120deg, rgb(var(--brand-900)), var(--green-dark) 55%, var(--green-dark));
          color: white;
        }

        .hero-glow {
          position: absolute;
          width: 230px;
          height: 230px;
          left: -70px;
          top: -100px;
          border-radius: 50%;
          background: rgba(255,255,255,.09);
          filter: blur(25px);
        }

        .hero-copy {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .hero-eyebrow {
          color: #BDEBDD;
          font-size: 16px;
          font-weight: 700;
        }

        .hero-copy h2 {
          margin: 0;
          color: #fff;
          font-size: 29px;
          font-weight: 900;
        }

        .hero-copy p {
          margin: 0;
          color: rgba(255,255,255,.78);
          font-size: 13px;
        }

        .login-brand-icon {
          position: absolute;
          z-index: 2;
          left: 25px;
          top: 25px;
          width: 67px;
          height: 67px;
          border-radius: 21px;
          box-shadow: 0 8px 22px rgba(0,0,0,.12);
        }

        .login-brand-icon svg {
          width: 100%;
          height: 100%;
        }

        .login-chart {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          width: 100%;
          height: 100%;
          opacity: .27;
          pointer-events: none;
        }

        /* المحتوى والعناوين */

        .auth-content {
          padding: 37px 40px 29px;
        }

        .signup-content {
          padding-top: 27px;
        }

        .auth-heading {
          margin-bottom: 29px;
          text-align: center;
        }

        .auth-heading h1 {
          margin: 0 0 8px;
          color: #101827;
          font-size: clamp(27px, 5vw, 39px);
          font-weight: 900;
          line-height: 1.55;
          letter-spacing: -.7px;
        }

        .auth-heading p {
          margin: 0;
          color: #626D7B;
          font-size: clamp(13px, 2vw, 18px);
          font-weight: 600;
        }

        .auth-kicker {
          display: inline-block;
          margin-bottom: 5px;
          color: var(--green-dark);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        /* حقول الإدخال */

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 22px;
        }

        .auth-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }

        .auth-field > label,
        .field-label-row label {
          color: #222B35;
          font-size: 16px;
          font-weight: 800;
        }

        .field-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .auth-input-wrap {
          position: relative;
          display: flex;
          flex-direction: row;
          align-items: center;
          direction: ltr;
          width: 100%;
          min-height: 62px;
          border: 1.5px solid var(--auth-border);
          border-radius: 17px;
          background: var(--auth-field);
          box-shadow: 0 2px 5px rgba(0,0,0,.015);
          transition:
            border-color .2s ease,
            box-shadow .2s ease,
            background .2s ease;
        }

        .auth-input-wrap:focus-within {
          border-color: var(--green);
          background: #FEFFFE;
          box-shadow: 0 0 0 4px rgba(16,185,129,.09);
        }

        .auth-input-wrap input {
          flex: 1;
          width: 100%;
          min-width: 0;
          height: 60px;
          padding: 0 17px;
          border: 0;
          outline: 0;
          background: transparent;
          color: #172B32;
          font-family: inherit;
          font-size: 15px;
          font-weight: 600;
          text-align: right;
          direction: rtl;
        }

        .auth-input-wrap input::placeholder {
          color: #A4AAB0;
          opacity: 1;
          font-weight: 500;
        }

        .auth-input-wrap input[type="email"],
        .auth-input-wrap input[dir="ltr"] {
          direction: ltr;
          text-align: left;
        }

        .field-icon {
          display: grid;
          place-items: center;
          flex: 0 0 53px;
          height: 100%;
          color: #687687;
        }

        .field-icon svg {
          width: 29px;
          height: 29px;
        }

        .eye-button {
          display: grid;
          place-items: center;
          flex: 0 0 49px;
          height: 49px;
          border: 0;
          background: transparent;
          color: #687687;
          cursor: pointer;
        }

        .eye-button svg {
          width: 27px;
          height: 27px;
        }

        .text-link {
          padding: 0;
          border: 0;
          background: transparent;
          color: var(--green-dark);
          font-family: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .text-link:hover {
          color: rgb(var(--brand-700));
        }

        /* مؤشر قوة كلمة المرور */

        .strength-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 9px;
          min-height: 25px;
          margin-top: 2px;
        }

        .strength-bars {
          display: flex;
          flex: 1;
          min-width: 130px;
          direction: ltr;
          gap: 5px;
        }

        .strength-bar {
          height: 8px;
          flex: 1;
          border-radius: 20px;
          background: #DDEDE7;
          transition: background .2s ease;
        }

        .strength-bar.active {
          background: linear-gradient(90deg,var(--green-dark),rgb(var(--brand-700)));
        }

        .strength-label {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #25343A;
          font-size: 12px;
          font-weight: 700;
        }

        .strength-label strong {
          color: var(--green-dark);
        }

        .strength-check {
          display: grid;
          place-items: center;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #E3F5EE;
          color: var(--green-dark);
          font-size: 12px;
        }

        .strength-check.complete {
          background: var(--green-dark);
          color: #fff;
        }

        /* الأزرار */

        .auth-submit {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 17px;
          width: 100%;
          min-height: 70px;
          margin-top: 2px;
          padding: 12px 20px;
          overflow: hidden;
          border: 0;
          border-radius: 18px;

          background: linear-gradient(105deg, var(--green-dark) 0%, rgb(var(--brand-700)) 55%, rgb(var(--brand-800)) 100%);

          color: #fff;

          box-shadow:
            0 9px 20px rgba(0,137,104,.20),
            inset 0 1px 0 rgba(255,255,255,.22);

          font-family: inherit;
          font-size: 21px;
          font-weight: 900;
          cursor: pointer;

          transition:
            transform .2s ease,
            box-shadow .2s ease,
            filter .2s ease,
            opacity .2s ease;
        }

        .auth-submit::before {
          content: "";
          position: absolute;
          top: -60%;
          left: -40%;
          width: 35%;
          height: 220%;
          transform: rotate(25deg);
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.16), transparent);
          transition: left .5s ease;
        }

        .auth-submit:hover:not(:disabled) {
          transform: translateY(-2px);
          filter: brightness(1.04);
          box-shadow: 0 13px 27px rgba(0,137,104,.27);
        }

        .auth-submit:hover:not(:disabled)::before {
          left: 110%;
        }

        .auth-submit:active:not(:disabled) {
          transform: translateY(0);
        }

        .auth-submit:disabled {
          opacity: .65;
          cursor: not-allowed;
        }

        .submit-arrow {
          font-size: 25px;
          font-weight: 500;
        }

        .submit-user {
          position: relative;
          display: flex;
          align-items: center;
        }

        .submit-user svg {
          width: 31px;
          height: 31px;
        }

        .submit-user b {
          margin-right: -3px;
          font-size: 20px;
        }

        /* مؤشر التحميل */

        .auth-spinner {
          display: inline-block;
          width: 20px;
          height: 20px;
          border: 2.5px solid rgba(255,255,255,.35);
          border-top-color: #fff;
          border-radius: 50%;
          animation: auth-spin .8s linear infinite;
        }

        @keyframes auth-spin {
          to { transform: rotate(360deg); }
        }

        /* رسائل الخطأ */

        .auth-message {
          margin: -9px 0 0;
          padding: 12px 14px;
          border: 1px solid #F0D8C6;
          border-radius: 11px;
          background: #FFF8F2;
          color: #98532C;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.8;
        }

        .auth-message.error {
          border-color: #FECACA;
          background: #FEF2F2;
          color: #B91C1C;
        }

        /* الانتقال بين الدخول والتسجيل */

        .auth-switch {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 27px;
          color: #252D34;
          font-size: 14px;
          font-weight: 700;
          text-align: center;
        }

        .auth-switch::before,
        .auth-switch::after {
          content: "";
          flex: 1;
          min-width: 18px;
          height: 1px;
          background: #E1E5E4;
        }

        .auth-switch a {
          color: var(--green-dark);
          font-weight: 900;
          text-decoration: underline;
          text-underline-offset: 4px;
        }

        .auth-switch a:hover {
          color: rgb(var(--brand-700));
        }

        /* شريط الحماية */

        .auth-security {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-height: 62px;
          margin-top: 25px;
          padding: 9px 14px;
          border: 1px solid rgba(7,155,117,.035);
          border-radius: 40px;

          background: linear-gradient(90deg, #E5F6EF, var(--green-pale));

          color: #526B65;
          font-size: 13px;
          font-weight: 700;
          text-align: center;
        }

        .security-icon {
          display: grid;
          place-items: center;
          flex: 0 0 32px;
          width: 32px;
          height: 32px;
          border-radius: 10px;
          background: var(--green-dark);
          color: white;
        }

        .security-icon svg {
          width: 20px;
          height: 20px;
        }

        @media (min-width: 900px) {
          .auth-card { max-width: 650px; }
        }

        @media (max-width: 600px) {
          .invest-auth {
            align-items: flex-start;
            padding: 15px 10px;
          }

          .auth-card {
            border-radius: 21px;
          }

          .auth-invitation,
          .auth-hero {
            margin: 9px 9px 0;
            border-radius: 17px;
          }

          .auth-invitation {
            min-height: 125px;
            grid-template-columns: 105px 1fr 54px;
            padding: 10px;
          }

          .gift-artwork {
            max-width: 112px;
          }

          .invitation-copy {
            padding-right: 4px;
          }

          .invitation-copy span {
            font-size: 12px;
          }

          .invitation-copy strong {
            font-size: 19px;
          }

          .invitation-user {
            width: 48px;
            height: 48px;
          }

          .invitation-user svg {
            width: 28px;
            height: 28px;
          }

          .auth-content {
            padding: 26px 20px 23px;
          }

          .signup-content {
            padding-top: 22px;
          }

          .auth-heading {
            margin-bottom: 23px;
          }

          .auth-form {
            gap: 18px;
          }

          .auth-field > label,
          .field-label-row label {
            font-size: 14px;
          }

          .auth-input-wrap {
            min-height: 55px;
            border-radius: 14px;
          }

          .auth-input-wrap input {
            height: 53px;
            font-size: 13px;
          }

          .auth-submit {
            min-height: 59px;
            border-radius: 14px;
            font-size: 18px;
          }

          .auth-security {
            min-height: 55px;
            font-size: 11px;
          }

          .auth-hero {
            min-height: 165px;
            padding: 22px;
          }

          .hero-copy h2 {
            font-size: 23px;
          }

          .login-brand-icon {
            width: 53px;
            height: 53px;
            left: 15px;
            top: 15px;
          }
        }

        @media (max-width: 360px) {
          .auth-content {
            padding-right: 15px;
            padding-left: 15px;
          }

          .auth-invitation {
            grid-template-columns: 83px 1fr 44px;
          }

          .gift-artwork {
            max-width: 92px;
          }

          .invitation-copy strong {
            font-size: 16px;
          }

          .invitation-user {
            width: 40px;
            height: 40px;
          }

          .strength-row {
            align-items: flex-start;
            flex-direction: column;
          }

          .auth-input-wrap input {
            font-size: 12px;
          }
        }

        .auth-submit:focus-visible,
        .eye-button:focus-visible,
        .text-link:focus-visible,
        .auth-switch a:focus-visible {
          outline: 3px solid rgba(7,155,117,.4);
          outline-offset: 3px;
        }

        /* Dark theme — complete visual-only treatment; authentication behavior is unchanged. */
                .dark .invest-auth {
          --auth-page: rgb(var(--surface));
          --auth-card: rgb(var(--panel));
          --auth-panel: rgb(var(--panel-raised));
          --auth-field: rgb(var(--surface-muted));
          --auth-text: rgb(var(--text));
          --auth-secondary: rgb(var(--text-secondary));
          --auth-tertiary: rgb(var(--text-tertiary));
          --auth-border: rgb(var(--border));
          background:
            radial-gradient(ellipse at 8% 12%, rgb(var(--brand-500) / .16), transparent 35%),
            radial-gradient(ellipse at 95% 85%, rgb(var(--brand-400) / .10), transparent 34%),
            var(--auth-page);
          color: var(--auth-text);
        }
        .dark .invest-auth .auth-background-glow { background: rgba(11,143,112,.16); }
        .dark .invest-auth .auth-background-grid {
          opacity: .10;
          background-image:
            linear-gradient(rgba(119,199,163,.12) 1px, transparent 1px),
            linear-gradient(90deg, rgba(119,199,163,.12) 1px, transparent 1px);
        }
        .dark .invest-auth .auth-card {
          background: var(--auth-card);
          border-color: var(--auth-border);
          box-shadow: 0 24px 70px rgba(0,0,0,.38), 0 4px 16px rgba(0,0,0,.22);
        }
        .dark .invest-auth .auth-invitation {
          border-color: #365B55;
          background:
            radial-gradient(ellipse at 12% 20%, rgba(255,255,255,.12), transparent 38%),
            linear-gradient(115deg, #063D34 0%, #075B49 42%, #123D3A 72%, #162F35 100%);
          box-shadow: inset 0 1px 2px rgba(255,255,255,.08), 0 8px 22px rgba(0,0,0,.16);
        }
        .dark .invest-auth .invitation-copy span { color: #8DE0BE; }
        .dark .invest-auth .invitation-copy strong { color: #F1F5F9; }
        .dark .invest-auth .invitation-user {
          background: rgba(11,143,112,.22);
          border-color: rgba(141,224,190,.35);
          color: #8DE0BE;
        }
        .dark .invest-auth .auth-heading h1,
        .dark .invest-auth .auth-heading h2,
        .dark .invest-auth .auth-field > label,
        .dark .invest-auth .field-label-row label,
        .dark .invest-auth .strength-label { color: var(--auth-text); }
        .dark .invest-auth .auth-heading p,
        .dark .invest-auth .auth-description,
        .dark .invest-auth .auth-switch,
        .dark .invest-auth .auth-security,
        .dark .invest-auth .strength-label small { color: var(--auth-secondary); }
        .dark .invest-auth .auth-kicker,
        .dark .invest-auth .strength-label strong { color: #8DE0BE; }
        .dark .invest-auth .auth-input-wrap {
          background: var(--auth-field);
          border-color: #3A506B;
          box-shadow: none;
        }
        .dark .invest-auth .auth-input-wrap:focus-within {
          background: var(--auth-field);
          border-color: rgb(var(--brand-400));
          box-shadow: 0 0 0 4px rgba(11,143,112,.20);
        }
        .dark .invest-auth .auth-input-wrap input {
          background: transparent;
          color: var(--auth-text);
        }
        .dark .invest-auth .auth-input-wrap input::placeholder { color: var(--auth-tertiary); }
        .dark .invest-auth .text-link,
        .dark .invest-auth .auth-switch a { color: #8DE0BE; }
        .dark .invest-auth .text-link:hover,
        .dark .invest-auth .auth-switch a:hover { color: #B5F0D6; }
        .dark .invest-auth .auth-input-wrap svg,
        .dark .invest-auth .eye-button { color: var(--auth-secondary); }
        .dark .invest-auth .strength-bar { background: #29443F; }
        .dark .invest-auth .strength-bar.active { background: linear-gradient(90deg,var(--green),rgb(var(--brand-400))); }
        .dark .invest-auth .strength-check { background: #153D35; color: #8DE0BE; }
        .dark .invest-auth .strength-check.complete { background: var(--green-dark); color: #FFFFFF; }
        .dark .invest-auth .auth-switch::before,
        .dark .invest-auth .auth-switch::after { background: var(--auth-border); }
        .dark .invest-auth .auth-security {
          background: var(--auth-panel);
          border-color: var(--auth-border);
        }
        .dark .invest-auth .security-icon { background: var(--green-dark); color: #FFFFFF; }
        .dark .invest-auth .auth-message:not(.error) {
          background: #35291D;
          border-color: #72502E;
          color: #F6C58F;
        }
        .dark .invest-auth .auth-message.error {
          background: #3B2027;
          border-color: #7F3541;
          color: #FCA5A5;
        }
        .dark .invest-auth .auth-submit { box-shadow: 0 8px 22px rgba(0,0,0,.24); }
        .dark .invest-auth .auth-submit:focus-visible,
        .dark .invest-auth .eye-button:focus-visible,
        .dark .invest-auth .text-link:focus-visible,
        .dark .invest-auth .auth-switch a:focus-visible {
          outline-color: rgba(141,224,190,.75);
        }

        @media (prefers-reduced-motion: reduce) {
          .invest-auth *,
          .invest-auth *::before,
          .invest-auth *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}