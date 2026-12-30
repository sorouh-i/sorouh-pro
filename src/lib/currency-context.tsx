"use client";
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import {
  CurrencyCode,
  FALLBACK_RATES,
  fetchExchangeRates,
  formatCurrency as formatFn,
  convertAmount as convertFn,
} from "./currency";

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  rates: Record<CurrencyCode, number>;
  lastUpdated: string | null;
  format: (amountSAR: number) => string;
  convert: (amountSAR: number) => number;
  refresh: () => Promise<void>;
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

const CURRENCY_KEY = "user_currency";
const RATES_KEY = "exchange_rates_cache";
const RATES_TIMESTAMP_KEY = "exchange_rates_timestamp";
const CACHE_DURATION = 15 * 60 * 1000; // 15 دقيقة

function normalizeCurrency(value: unknown): CurrencyCode | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return code in FALLBACK_RATES ? (code as CurrencyCode) : null;
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(FALLBACK_RATES);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // 1) القيمة المحلية أولاً (لتجنب وميض الواجهة)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
      if (stored && stored in FALLBACK_RATES) {
        setCurrencyState(stored);
      }
    } catch {}
  }, []);

  // 2) عملة المستثمر من الخادم — لها الأولوية على القيمة المحلية
  useEffect(() => {
    let cancelled = false;

    async function loadAccountCurrency() {
      try {
        const res = await fetch("/api/portal/data", { cache: "no-store" });
        if (!res.ok) return;

        const data = await res.json();
        const code =
          normalizeCurrency(data?.investor?.currency) ||
          normalizeCurrency(data?.currency);

        if (!cancelled && code) {
          setCurrencyState(code);
          try {
            localStorage.setItem(CURRENCY_KEY, code);
          } catch {}
        }
      } catch {
        // تجاهل — نكتفي بالقيمة المحلية/الافتراضية
      }
    }

    loadAccountCurrency();

    return () => {
      cancelled = true;
    };
  }, []);

  const loadRates = useCallback(async (force = false) => {
    try {
      if (!force) {
        const cached = localStorage.getItem(RATES_KEY);
        const ts = localStorage.getItem(RATES_TIMESTAMP_KEY);
        if (cached && ts && Date.now() - Number(ts) < CACHE_DURATION) {
          const parsed = JSON.parse(cached);
          setRates(parsed);
          setLastUpdated(new Date(Number(ts)).toISOString());
          return;
        }
      }
      const fresh = await fetchExchangeRates();
      setRates(fresh);
      const now = Date.now();
      localStorage.setItem(RATES_KEY, JSON.stringify(fresh));
      localStorage.setItem(RATES_TIMESTAMP_KEY, String(now));
      setLastUpdated(new Date(now).toISOString());
    } catch {}
  }, []);

  useEffect(() => {
    loadRates();
  }, [loadRates]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadRates();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [loadRates]);

  const refresh = useCallback(async () => {
    await loadRates(true);
  }, [loadRates]);

  function setCurrency(c: CurrencyCode) {
    const code = normalizeCurrency(c);
    if (!code) return;
    setCurrencyState(code);
    try {
      localStorage.setItem(CURRENCY_KEY, code);
    } catch {}
  }

  const format = (amountSAR: number) => formatFn(amountSAR, currency, rates);
  const convert = (amountSAR: number) => convertFn(amountSAR, currency, rates);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, rates, lastUpdated, format, convert, refresh }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be inside CurrencyProvider");
  return ctx;
}
