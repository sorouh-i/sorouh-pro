import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans:  ["var(--font-arabic)", "var(--font-latin)", "system-ui", "sans-serif"],
        latin: ["var(--font-latin)", "system-ui", "sans-serif"],
      },

      colors: {
        brand: {
          50:  "rgb(var(--brand-50)  / <alpha-value>)",
          100: "rgb(var(--brand-100) / <alpha-value>)",
          200: "rgb(var(--brand-200) / <alpha-value>)",
          300: "rgb(var(--brand-300) / <alpha-value>)",
          400: "rgb(var(--brand-400) / <alpha-value>)",
          500: "rgb(var(--brand-500) / <alpha-value>)",
          600: "rgb(var(--brand-600) / <alpha-value>)",
          700: "rgb(var(--brand-700) / <alpha-value>)",
          800: "rgb(var(--brand-800) / <alpha-value>)",
          900: "rgb(var(--brand-900) / <alpha-value>)",
          950: "rgb(var(--brand-950) / <alpha-value>)",
        },

        neutral: {
          50: "rgb(var(--neutral-50) / <alpha-value>)",
          100: "rgb(var(--neutral-100) / <alpha-value>)",
          200: "rgb(var(--neutral-200) / <alpha-value>)",
          300: "rgb(var(--neutral-300) / <alpha-value>)",
          400: "rgb(var(--neutral-400) / <alpha-value>)",
          500: "rgb(var(--neutral-500) / <alpha-value>)",
          600: "rgb(var(--neutral-600) / <alpha-value>)",
          700: "rgb(var(--neutral-700) / <alpha-value>)",
          800: "rgb(var(--neutral-800) / <alpha-value>)",
          900: "rgb(var(--neutral-900) / <alpha-value>)",
          950: "rgb(var(--neutral-950) / <alpha-value>)",
        },

        "brand-cta": {
          from: "rgb(var(--brand-cta-from) / <alpha-value>)",
          to:   "rgb(var(--brand-cta-to)   / <alpha-value>)",
        },

        "brand-hero": {
          from: "rgb(var(--brand-hero-from) / <alpha-value>)",
          via:  "rgb(var(--brand-hero-via)  / <alpha-value>)",
          to:   "rgb(var(--brand-hero-to)   / <alpha-value>)",
        },

        "on-brand": "rgb(var(--on-brand) / <alpha-value>)",

        /* ── Surfaces ─────────────────────────────── */
        surface: {
          DEFAULT: "rgb(var(--surface)        / <alpha-value>)", // خلفية الصفحة
          subtle:  "rgb(var(--surface-subtle) / <alpha-value>)",
          muted:   "rgb(var(--surface-muted)  / <alpha-value>)",
          panel:   "rgb(var(--panel)          / <alpha-value>)", // بطاقات
          raised:  "rgb(var(--panel-raised)   / <alpha-value>)", // elevated/popovers
        },

        /* ── Ink ──────────────────────────────────── */
        ink: {
          DEFAULT:   "rgb(var(--text)           / <alpha-value>)",
          secondary: "rgb(var(--text-secondary) / <alpha-value>)",
          tertiary:  "rgb(var(--text-tertiary)  / <alpha-value>)",
          muted:     "rgb(var(--muted)          / <alpha-value>)",
        },

        line: "rgb(var(--border) / <alpha-value>)",

        success: "rgb(var(--success) / <alpha-value>)",
        danger:  "rgb(var(--danger)  / <alpha-value>)",
        warning: "rgb(var(--warning) / <alpha-value>)",
        info:    "rgb(var(--info)    / <alpha-value>)",
      },

      boxShadow: {
        soft:  "0 4px 20px -2px rgb(var(--shadow-color) / var(--shadow-opacity-soft))",
        float: "0 10px 30px -5px rgb(var(--shadow-color) / var(--shadow-opacity-float))",
      },

      animation: {
        "fade-in":  "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
      },
      keyframes: {
        fadeIn:  { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;