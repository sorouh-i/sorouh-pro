/**
 * SOROUH Design Tokens
 * المصدر التشغيلي الوحيد للألوان هو متغيرات CSS في src/app/globals.css.
 * هذه الواجهة توفر مراجع TypeScript إلى المتغيرات نفسها دون إعادة تعريف قيم Hex.
 */

const cssColor = (name: string) => `rgb(var(${name}) / <alpha-value>)`;

export const colors = {
  brand: {
    50: cssColor("--brand-50"),
    100: cssColor("--brand-100"),
    200: cssColor("--brand-200"),
    300: cssColor("--brand-300"),
    400: cssColor("--brand-400"),
    500: cssColor("--brand-500"),
    600: cssColor("--brand-600"),
    700: cssColor("--brand-700"),
    800: cssColor("--brand-800"),
    900: cssColor("--brand-900"),
    950: cssColor("--brand-950"),
  },
  neutral: {
    50: cssColor("--neutral-50"),
    100: cssColor("--neutral-100"),
    200: cssColor("--neutral-200"),
    300: cssColor("--neutral-300"),
    400: cssColor("--neutral-400"),
    500: cssColor("--neutral-500"),
    600: cssColor("--neutral-600"),
    700: cssColor("--neutral-700"),
    800: cssColor("--neutral-800"),
    900: cssColor("--neutral-900"),
    950: cssColor("--neutral-950"),
  },
  success: {
    50: cssColor("--success-50"),
    100: cssColor("--success-100"),
    200: cssColor("--success-200"),
    300: cssColor("--success-300"),
    400: cssColor("--success-400"),
    500: cssColor("--success"),
    600: cssColor("--success-600"),
    700: cssColor("--success-700"),
    800: cssColor("--success-800"),
    900: cssColor("--success-900"),
  },
  danger: {
    50: cssColor("--danger-50"),
    100: cssColor("--danger-100"),
    200: cssColor("--danger-200"),
    300: cssColor("--danger-300"),
    400: cssColor("--danger-400"),
    500: cssColor("--danger"),
    600: cssColor("--danger-600"),
    700: cssColor("--danger-700"),
    800: cssColor("--danger-800"),
    900: cssColor("--danger-900"),
  },
  warning: {
    50: cssColor("--warning-50"),
    100: cssColor("--warning-100"),
    200: cssColor("--warning-200"),
    300: cssColor("--warning-300"),
    400: cssColor("--warning-400"),
    500: cssColor("--warning"),
    600: cssColor("--warning-600"),
    700: cssColor("--warning-700"),
    800: cssColor("--warning-800"),
    900: cssColor("--warning-900"),
  },
  info: {
    50: cssColor("--info-50"),
    100: cssColor("--info-100"),
    200: cssColor("--info-200"),
    300: cssColor("--info-300"),
    400: cssColor("--info-400"),
    500: cssColor("--info"),
    600: cssColor("--info-600"),
    700: cssColor("--info-700"),
    800: cssColor("--info-800"),
    900: cssColor("--info-900"),
  },
} as const;

export const semantic = {
  "text-primary": "rgb(var(--text))",
  "text-secondary": "rgb(var(--text-secondary))",
  "text-tertiary": "rgb(var(--text-tertiary))",
  "text-muted": "rgb(var(--muted))",
  "text-inverse": "rgb(var(--on-brand))",
  "text-brand": "rgb(var(--brand-600))",
  "text-success": "rgb(var(--success))",
  "text-danger": "rgb(var(--danger))",
  "text-warning": "rgb(var(--warning))",
  "text-info": "rgb(var(--info))",
  "bg-base": "rgb(var(--panel))",
  "bg-subtle": "rgb(var(--surface))",
  "bg-muted": "rgb(var(--surface-muted))",
  "bg-emphasis": "rgb(var(--neutral-900))",
  "bg-brand": "rgb(var(--brand-600))",
  "bg-success-soft": "rgb(var(--success-50))",
  "bg-danger-soft": "rgb(var(--danger-50))",
  "bg-warning-soft": "rgb(var(--warning-50))",
  "bg-info-soft": "rgb(var(--info-50))",
  "border-subtle": "rgb(var(--border))",
  "border-default": "rgb(var(--border-default))",
  "border-strong": "rgb(var(--border-strong))",
  "border-focus": "rgb(var(--brand-500))",
} as const;

export const categoryAccents = {
  blue: "rgb(var(--category-blue))",
  purple: "rgb(var(--category-purple))",
  red: "rgb(var(--category-red))",
  green: "rgb(var(--category-green))",
  orange: "rgb(var(--category-orange))",
  cyan: "rgb(var(--category-cyan))",
  indigo: "rgb(var(--category-indigo))",
  pink: "rgb(var(--category-pink))",
  neutral: "rgb(var(--category-neutral))",
} as const;

export const themes = {
  light: {
    page: "rgb(var(--surface))",
    panel: "rgb(var(--panel))",
    panelSubtle: "rgb(var(--surface-subtle))",
    panelMuted: "rgb(var(--surface-muted))",
    text: "rgb(var(--text))",
    textSecondary: "rgb(var(--text-secondary))",
    textTertiary: "rgb(var(--text-tertiary))",
    border: "rgb(var(--border))",
    panelRaised: "rgb(var(--panel-raised))",
  },
  dark: {
    page: "rgb(var(--surface))",
    panel: "rgb(var(--panel))",
    panelSubtle: "rgb(var(--surface-subtle))",
    panelMuted: "rgb(var(--surface-muted))",
    text: "rgb(var(--text))",
    textSecondary: "rgb(var(--text-secondary))",
    textTertiary: "rgb(var(--text-tertiary))",
    border: "rgb(var(--border))",
    panelRaised: "rgb(var(--panel-raised))",
  },
} as const;

export const spacing = {
  2: "2px", 4: "4px", 8: "8px", 12: "12px", 16: "16px",
  24: "24px", 32: "32px", 40: "40px", 48: "48px",
  64: "64px", 80: "80px", 96: "96px",
} as const;

export const radius = {
  sm: "8px", md: "12px", lg: "16px", xl: "24px", full: "9999px",
} as const;

export const typography = {
  display: { size: "48px", lineHeight: "56px", weight: 700 },
  h1: { size: "32px", lineHeight: "40px", weight: 700 },
  h2: { size: "24px", lineHeight: "32px", weight: 600 },
  h3: { size: "20px", lineHeight: "28px", weight: 600 },
  bodyLg: { size: "16px", lineHeight: "24px", weight: 400 },
  body: { size: "14px", lineHeight: "22px", weight: 400 },
  caption: { size: "12px", lineHeight: "18px", weight: 500 },
  micro: { size: "11px", lineHeight: "16px", weight: 500 },
} as const;

export const shadows = {
  none: "none",
  subtle: "0 1px 2px 0 rgb(0 0 0 / 0.04)",
  sm: "0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)",
  md: "0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)",
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.05)",
  xl: "0 20px 25px -5px rgb(0 0 0 / 0.10), 0 8px 10px -6px rgb(0 0 0 / 0.05)",
} as const;

export const motion = {
  duration: { micro: 150, transition: 250, emphasis: 800, draw: 1000, page: 400 },
  easing: {
    out: "cubic-bezier(0.16, 1, 0.3, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },
} as const;

export type ColorScale = typeof colors;
export type SemanticToken = keyof typeof semantic;
