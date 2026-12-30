"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { setGlobalIntervalMultiplier } from "./use-live-data";

export type Theme = "light" | "dark" | "system";
export type TextSize = "small" | "medium" | "large";
export type Language = "ar" | "en";

interface PreferencesValue {
  language: Language;
  theme: Theme;
  textSize: TextSize;
  animations: boolean;
  brandName: string;
  appLock: boolean;
  autoSync: boolean;
  dataSaver: boolean;
  developerMode: boolean;
  notifications: {
    newRequest: boolean;
    newInvestor: boolean;
    weeklyReminder: boolean;
    financial: boolean;
    security: boolean;
    document: boolean;
    system: boolean;
  };
  accentColor: string;
  chatBackground: string | null;

  setLanguage: (language: Language) => void;
  setTheme: (t: Theme) => void;
  setTextSize: (s: TextSize) => void;
  setAnimations: (a: boolean) => void;
  setBrandName: (b: string) => void;
  setAppLock: (v: boolean) => void;
  setAutoSync: (v: boolean) => void;
  setDataSaver: (v: boolean) => void;
  setDeveloperMode: (v: boolean) => void;
  setNotification: (
    key: keyof PreferencesValue["notifications"],
    v: boolean
  ) => void;
  setAccentColor: (c: string) => void;
  setChatBackground: (b: string | null) => void;
}

const KEYS = {
  language: "language",
  theme: "theme",
  textSize: "textSize",
  animations: "animations",
  brandName: "brandName",
  appLock: "appLock",
  autoSync: "autoSync",
  dataSaver: "dataSaver",
  developerMode: "developerMode",
  notifications: "notifications",
  accentColor: "accentColor",
  chatBackground: "chatBackground",
} as const;

const DEFAULT_LANGUAGE: Language = "ar";
const DEFAULT_BRAND = "صروح الاستثمار";

const DEFAULT_NOTIFS = {
  newRequest: true,
  newInvestor: true,
  weeklyReminder: false,
  financial: true,
  security: true,
  document: true,
  system: true,
};

// اللون الافتراضي الذي تُشتق منه درجات الهوية في globals.css
const DEFAULT_ACCENT = "#0b8f70";

const PreferencesContext = createContext<PreferencesValue | null>(null);

// ── التحقق من اللغة ──
function normalizeLanguage(value: unknown): Language {
  return value === "en" ? "en" : "ar";
}

function normalizeTheme(value: unknown): Theme {
  return value === "dark" || value === "system" ? value : "light";
}

// ── تطبيق اللغة واتجاه الصفحة ──
function applyLanguage(language: Language) {
  if (typeof document === "undefined") return;

  document.documentElement.setAttribute("lang", language);
  document.documentElement.setAttribute(
    "dir",
    language === "ar" ? "rtl" : "ltr"
  );
}

// ── hex → "R G B" ──
function hexToRgbTriplet(hex: string): string | null {
  const clean = hex.replace("#", "");

  if (clean.length !== 6) return null;

  const num = parseInt(clean, 16);

  if (Number.isNaN(num)) return null;

  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;

  return `${r} ${g} ${b}`;
}

// ── أدوات اشتقاق درجات الهوية مع ضمان تباين النص الأبيض ──
function scaleTriplet(triplet: string, factor: number): string {
  const [r, g, b] = triplet.split(" ").map(Number);
  return [
    Math.round(Math.min(255, Math.max(0, r * factor))),
    Math.round(Math.min(255, Math.max(0, g * factor))),
    Math.round(Math.min(255, Math.max(0, b * factor))),
  ].join(" ");
}

function mixTriplets(
  first: string,
  second: string,
  secondWeight: number
): string {
  const a = first.split(" ").map(Number);
  const b = second.split(" ").map(Number);
  return a.map((value, index) =>
    Math.round(value * (1 - secondWeight) + b[index] * secondWeight)
  ).join(" ");
}

function relativeLuminance(triplet: string): number {
  const channels = triplet.split(" ").map(Number).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastWithWhite(triplet: string): number {
  return 1.05 / (relativeLuminance(triplet) + 0.05);
}

function computeMultiplier(
  autoSync: boolean,
  dataSaver: boolean
): number {
  if (!autoSync && dataSaver) return 100;
  if (!autoSync) return 20;
  if (dataSaver) return 5;

  return 1;
}

export function PreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [language, setLanguageState] =
    useState<Language>(DEFAULT_LANGUAGE);

  const [theme, setThemeState] = useState<Theme>("light");
  const [textSize, setTextSizeState] =
    useState<TextSize>("medium");
  const [animations, setAnimationsState] =
    useState<boolean>(true);
  const [brandName, setBrandNameState] =
    useState<string>(DEFAULT_BRAND);
  const [appLock, setAppLockState] =
    useState<boolean>(false);
  const [autoSync, setAutoSyncState] =
    useState<boolean>(true);
  const [dataSaver, setDataSaverState] =
    useState<boolean>(false);
  const [developerMode, setDeveloperModeState] =
    useState<boolean>(false);
  const [notifications, setNotificationsState] =
    useState(DEFAULT_NOTIFS);
  const [accentColor, setAccentColorState] =
    useState<string>(DEFAULT_ACCENT);
  const [chatBackground, setChatBackgroundState] =
    useState<string | null>(null);

  const [mounted, setMounted] = useState(false);
  const [serverReady, setServerReady] = useState(false);
  const [serverScope, setServerScope] =
    useState<string | null>(null);

  const serverScopeRef = useRef<string | null>(null);

  // ── تحميل التفضيلات المحلية ──
  useEffect(() => {
    const savedLanguage = normalizeLanguage(
      localStorage.getItem(KEYS.language)
    );

    const t = normalizeTheme(localStorage.getItem(KEYS.theme));

    const s =
      (localStorage.getItem(KEYS.textSize) as TextSize) ||
      "medium";

    const a =
      localStorage.getItem(KEYS.animations) !== "false";

    const lock =
      localStorage.getItem(KEYS.appLock) === "true";

    const as =
      localStorage.getItem(KEYS.autoSync) !== "false";

    const ds =
      localStorage.getItem(KEYS.dataSaver) === "true";

    const dm =
      localStorage.getItem(KEYS.developerMode) === "true";

    const ac =
      localStorage.getItem(KEYS.accentColor) ||
      DEFAULT_ACCENT;

    const cb = localStorage.getItem(KEYS.chatBackground);

    let n = DEFAULT_NOTIFS;

    try {
      const raw = localStorage.getItem(KEYS.notifications);

      if (raw) {
        n = { ...DEFAULT_NOTIFS, ...JSON.parse(raw) };
      }
    } catch {}

    setLanguageState(savedLanguage);
    applyLanguage(savedLanguage);

    setThemeState(t);
    setTextSizeState(s);
    setAnimationsState(a);

    const savedBrand = localStorage.getItem(KEYS.brandName);

    const normalizedBrand =
      savedBrand === "InvestorDesk"
        ? DEFAULT_BRAND
        : savedBrand || DEFAULT_BRAND;

    setBrandNameState(normalizedBrand);
    setAppLockState(lock);
    setAutoSyncState(as);
    setDataSaverState(ds);
    setDeveloperModeState(dm);
    setNotificationsState(n);
    setAccentColorState(ac);
    setChatBackgroundState(
      cb && cb.length > 0 ? cb : null
    );

    applyTheme(t);
    applyTextSize(s);
    applyAnimations(a);
    applyAccentColor(ac);

    setGlobalIntervalMultiplier(
      computeMultiplier(as, ds)
    );

    setMounted(true);

    const mq = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const onChange = () => {
      if (
        (localStorage.getItem(KEYS.theme) as Theme) ===
        "system"
      ) {
        applyTheme("system");
      }
    };

    mq.addEventListener("change", onChange);

    // ── مزامنة التغييرات بين علامات التبويب ──
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.language) {
        const v = normalizeLanguage(e.newValue);
        setLanguageState(v);
        applyLanguage(v);
      }

      if (e.key === KEYS.theme) {
        const v = normalizeTheme(e.newValue);
        setThemeState(v);
        applyTheme(v);
      }

      if (e.key === KEYS.textSize) {
        const v =
          (e.newValue as TextSize) || "medium";
        setTextSizeState(v);
        applyTextSize(v);
      }

      if (e.key === KEYS.animations) {
        const v = e.newValue !== "false";
        setAnimationsState(v);
        applyAnimations(v);
      }

      if (e.key === KEYS.brandName) {
        setBrandNameState(
          e.newValue === "InvestorDesk"
            ? DEFAULT_BRAND
            : e.newValue || DEFAULT_BRAND
        );
      }

      if (e.key === KEYS.appLock) {
        setAppLockState(e.newValue === "true");
      }

      if (e.key === KEYS.autoSync) {
        const v = e.newValue !== "false";
        setAutoSyncState(v);

        setGlobalIntervalMultiplier(
          computeMultiplier(
            v,
            localStorage.getItem(KEYS.dataSaver) === "true"
          )
        );
      }

      if (e.key === KEYS.dataSaver) {
        const v = e.newValue === "true";
        setDataSaverState(v);

        setGlobalIntervalMultiplier(
          computeMultiplier(
            localStorage.getItem(KEYS.autoSync) !== "false",
            v
          )
        );
      }

      if (e.key === KEYS.developerMode) {
        setDeveloperModeState(e.newValue === "true");
      }

      if (e.key === KEYS.notifications) {
        try {
          setNotificationsState({
            ...DEFAULT_NOTIFS,
            ...(e.newValue
              ? JSON.parse(e.newValue)
              : {}),
          });
        } catch {}
      }

      if (e.key === KEYS.accentColor) {
        const v = e.newValue || DEFAULT_ACCENT;
        setAccentColorState(v);
        applyAccentColor(v);
      }

      if (e.key === KEYS.chatBackground) {
        setChatBackgroundState(
          e.newValue && e.newValue.length > 0
            ? e.newValue
            : null
        );
      }
    };

    window.addEventListener("storage", onStorage);

    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // ── تحميل تفضيلات الحساب من الخادم ──
  useEffect(() => {
    if (!mounted) return;

    let active = true;

    const applyPayload = (payload: any) => {
      const configured =
        payload?.configured === true &&
        payload?.preferences &&
        typeof payload.preferences === "object";

      // الحساب الذي لا يملك تفضيلات محفوظة لا يفرض قيماً افتراضية
      // فوق إعدادات الجهاز/المتصفح الحالية.
      if (!configured) {
        serverScopeRef.current = payload?.scope || null;
        setServerScope(serverScopeRef.current);
        setServerReady(true);
        return;
      }

      const p = payload.preferences;
      const savedLocalLanguage = localStorage.getItem(KEYS.language);
      const resolvedLanguage = normalizeLanguage(
        p.language ?? savedLocalLanguage ?? language
      );
      const resolvedTheme = normalizeTheme(p.theme ?? theme);
      const resolvedTextSize: TextSize =
        p.textSize === "small" || p.textSize === "large"
          ? p.textSize
          : p.textSize === "medium"
            ? "medium"
            : textSize;
      const resolvedAnimations =
        typeof p.animations === "boolean" ? p.animations : animations;
      const resolvedAppLock =
        typeof p.appLock === "boolean" ? p.appLock : appLock;
      const resolvedAutoSync =
        typeof p.autoSync === "boolean" ? p.autoSync : autoSync;
      const resolvedDataSaver =
        typeof p.dataSaver === "boolean" ? p.dataSaver : dataSaver;
      const resolvedDeveloperMode =
        typeof p.developerMode === "boolean"
          ? p.developerMode
          : developerMode;
      const resolvedNotifications =
        p.notifications && typeof p.notifications === "object"
          ? { ...DEFAULT_NOTIFS, ...p.notifications }
          : notifications;
      const resolvedAccent =
        typeof p.accentColor === "string" &&
        /^#([0-9a-fA-F]{6})$/.test(p.accentColor)
          ? p.accentColor
          : accentColor;
      const resolvedBrandName =
        typeof p.brandName === "string" && p.brandName.length > 0
          ? p.brandName
          : brandName;

      setLanguageState(resolvedLanguage);
      applyLanguage(resolvedLanguage);
      setThemeState(resolvedTheme);
      setTextSizeState(resolvedTextSize);
      setAnimationsState(resolvedAnimations);
      setBrandNameState(resolvedBrandName);
      setAppLockState(resolvedAppLock);
      setAutoSyncState(resolvedAutoSync);
      setDataSaverState(resolvedDataSaver);
      setDeveloperModeState(resolvedDeveloperMode);
      setNotificationsState(resolvedNotifications);
      setAccentColorState(resolvedAccent);

      applyTheme(resolvedTheme);
      applyTextSize(resolvedTextSize);
      applyAnimations(resolvedAnimations);
      applyAccentColor(resolvedAccent);

      setGlobalIntervalMultiplier(
        computeMultiplier(resolvedAutoSync, resolvedDataSaver)
      );

      serverScopeRef.current = payload?.scope || null;
      setServerScope(serverScopeRef.current);
      setServerReady(true);
    };

    const load = async (force = false) => {
      try {
        const response = await fetch(
          "/api/preferences",
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Preferences unavailable");
        }

        const payload = await response.json();

        if (!active) return;

        if (
          force ||
          (payload?.scope &&
            payload.scope !== serverScopeRef.current)
        ) {
          applyPayload(payload);
        }
      } catch {
        if (active && force) {
          serverScopeRef.current = null;
          setServerScope(null);
          setServerReady(false);
        }
      }
    };

    void load(true);

    const onFocus = () => {
      void load(false);
    };

    // [bandwidth-fix] disabled: window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      // [bandwidth-fix] disabled: window.removeEventListener("focus", onFocus);
    };
  }, [mounted]);

  // ── حفظ تفضيلات الحساب على الخادم ──
  useEffect(() => {
    if (!mounted || !serverReady) return;

    const timer = window.setTimeout(() => {
      fetch("/api/preferences", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify({
          scope: serverScope,
          preferences: {
            language,
            theme,
            textSize,
            animations,
            brandName,
            appLock,
            autoSync,
            dataSaver,
            developerMode,
            notifications,
            accentColor,
          },
        }),
      })
        .then(async (response) => {
          if (!response.ok) {
            const payload = await response
              .json()
              .catch(() => ({}));

            throw new Error(
              payload.error ||
                "تعذر حفظ تفضيلات الحساب"
            );
          }
        })
        .catch((error) => {
          window.dispatchEvent(
            new CustomEvent(
              "investordesk:preferences-error",
              {
                detail:
                  error instanceof Error
                    ? error.message
                    : "تعذر حفظ التفضيلات",
              }
            )
          );
        });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [
    mounted,
    serverReady,
    serverScope,
    language,
    theme,
    textSize,
    animations,
    brandName,
    appLock,
    autoSync,
    dataSaver,
    developerMode,
    notifications,
    accentColor,
  ]);

  // ── حفظ التفضيلات محليًا ──
  useEffect(() => {
    if (!mounted) return;

    try {
      localStorage.setItem(KEYS.language, language);
      localStorage.setItem(KEYS.theme, theme);
      localStorage.setItem(KEYS.textSize, textSize);
      localStorage.setItem(
        KEYS.animations,
        String(animations)
      );
      localStorage.setItem(KEYS.brandName, brandName);
      localStorage.setItem(KEYS.appLock, String(appLock));
      localStorage.setItem(KEYS.autoSync, String(autoSync));
      localStorage.setItem(KEYS.dataSaver, String(dataSaver));
      localStorage.setItem(
        KEYS.developerMode,
        String(developerMode)
      );
      localStorage.setItem(
        KEYS.notifications,
        JSON.stringify(notifications)
      );
      localStorage.setItem(KEYS.accentColor, accentColor);

      if (chatBackground && chatBackground.length > 0) {
        localStorage.setItem(
          KEYS.chatBackground,
          chatBackground
        );
      } else {
        localStorage.removeItem(KEYS.chatBackground);
      }
    } catch {}
  }, [
    language,
    theme,
    textSize,
    animations,
    brandName,
    appLock,
    autoSync,
    dataSaver,
    developerMode,
    notifications,
    accentColor,
    chatBackground,
    mounted,
  ]);

  // ── تطبيق الثيم ──
  function applyTheme(t: Theme) {
    if (typeof document === "undefined") return;

    const isDark =
      t === "dark" ||
      (t === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);

    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.setAttribute("data-theme", isDark ? "dark" : "light");
    root.setAttribute("data-theme-preference", t);
  }

  // ── تطبيق حجم الخط ──
  function applyTextSize(s: TextSize) {
    if (typeof document === "undefined") return;

    document.documentElement.setAttribute(
      "data-text-size",
      s
    );
  }

  // ── تطبيق الحركة ──
  function applyAnimations(a: boolean) {
    if (typeof document === "undefined") return;

    if (a) {
      document.documentElement.removeAttribute(
        "data-animations"
      );
    } else {
      document.documentElement.setAttribute(
        "data-animations",
        "off"
      );
    }
  }

  // ── تطبيق اللون ──
  function applyAccentColor(hex: string) {
    if (typeof document === "undefined") return;
    if (!/^#([0-9a-fA-F]{6})$/.test(hex)) return;

    const base = hexToRgbTriplet(hex);
    if (!base) return;

    // اجعل الدرجة المستخدمة للنصوص/الأزرار ذات النص الأبيض تحقق AA (4.5:1).
    let accessibleFactor = 1;
    while (
      contrastWithWhite(scaleTriplet(base, accessibleFactor)) < 5.2 &&
      accessibleFactor > 0.25
    ) {
      accessibleFactor -= 0.02;
    }

    const root = document.documentElement;
    const shade = (factor: number) =>
      scaleTriplet(base, accessibleFactor * factor);
    const white = "255 255 255";

    root.style.setProperty("--brand-50", mixTriplets(base, white, 0.94));
    root.style.setProperty("--brand-100", mixTriplets(base, white, 0.84));
    root.style.setProperty("--brand-200", mixTriplets(base, white, 0.62));
    root.style.setProperty("--brand-300", base);
    root.style.setProperty("--brand-400", shade(1));
    root.style.setProperty("--brand-500", shade(0.90));
    root.style.setProperty("--brand-600", shade(0.78));
    root.style.setProperty("--brand-700", shade(0.66));
    root.style.setProperty("--brand-800", shade(0.54));
    root.style.setProperty("--brand-900", shade(0.42));
    root.style.setProperty("--brand-950", shade(0.30));

    root.style.setProperty("--brand-cta-from", shade(0.90));
    root.style.setProperty("--brand-cta-to", shade(0.78));
    root.style.setProperty("--brand-hero-from", shade(0.30));
    root.style.setProperty("--brand-hero-via", shade(0.42));
    root.style.setProperty("--brand-hero-to", shade(0.66));
  }

  // ── setters ──
  const setLanguage = (v: Language) => {
    const normalized = normalizeLanguage(v);

    setLanguageState(normalized);
    applyLanguage(normalized);
  };

  const setTheme = (t: Theme) => {
    const normalized = normalizeTheme(t);
    setThemeState(normalized);
    applyTheme(normalized);
  };

  const setTextSize = (s: TextSize) => {
    setTextSizeState(s);
    applyTextSize(s);
  };

  const setAnimations = (a: boolean) => {
    setAnimationsState(a);
    applyAnimations(a);
  };

  const setBrandName = (b: string) => {
    setBrandNameState(b);
  };

  const setAppLock = (v: boolean) => {
    setAppLockState(v);
  };

  const setAutoSync = (v: boolean) => {
    setAutoSyncState(v);
    setGlobalIntervalMultiplier(
      computeMultiplier(v, dataSaver)
    );
  };

  const setDataSaver = (v: boolean) => {
    setDataSaverState(v);
    setGlobalIntervalMultiplier(
      computeMultiplier(autoSync, v)
    );
  };

  const setDeveloperMode = (v: boolean) => {
    setDeveloperModeState(v);
  };

  const setNotification = (
    key: keyof typeof DEFAULT_NOTIFS,
    v: boolean
  ) =>
    setNotificationsState((prev) => ({
      ...prev,
      [key]: v,
    }));

  const setAccentColor = (c: string) => {
    setAccentColorState(c);
    applyAccentColor(c);
  };

  const setChatBackground = (b: string | null) => {
    setChatBackgroundState(b);
  };

  return (
    <PreferencesContext.Provider
      value={{
        language,
        theme,
        textSize,
        animations,
        brandName,
        appLock,
        autoSync,
        dataSaver,
        developerMode,
        notifications,
        accentColor,
        chatBackground,

        setLanguage,
        setTheme,
        setTextSize,
        setAnimations,
        setBrandName,
        setAppLock,
        setAutoSync,
        setDataSaver,
        setDeveloperMode,
        setNotification,
        setAccentColor,
        setChatBackground,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);

  if (!ctx) {
    throw new Error(
      "usePreferences must be used within PreferencesProvider"
    );
  }

  return ctx;
}