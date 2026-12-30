export type CurrencyCode = "SAR" | "USD" | "AED" | "KWD" | "QAR" | "BHD" | "OMR";

export interface CurrencyInfo {
  code: CurrencyCode;
  name: string;
  symbol: string;
  flag: string;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  SAR: { code: "SAR", name: "ريال سعودي", symbol: "ر.س", flag: "🇸🇦", decimals: 0 },
  USD: { code: "USD", name: "دولار أمريكي", symbol: "USDT", flag: "🇺🇸", decimals: 2 },
  AED: { code: "AED", name: "درهم إماراتي", symbol: "د.إ", flag: "🇦🇪", decimals: 0 },
  KWD: { code: "KWD", name: "دينار كويتي", symbol: "د.ك", flag: "🇰🇼", decimals: 2 },
  QAR: { code: "QAR", name: "ريال قطري", symbol: "ر.ق", flag: "🇶🇦", decimals: 0 },
  BHD: { code: "BHD", name: "دينار بحريني", symbol: "د.ب", flag: "🇧🇭", decimals: 2 },
  OMR: { code: "OMR", name: "ريال عماني", symbol: "ر.ع", flag: "🇴🇲", decimals: 2 },
};

// SAR مثبت رسمياً بـ 3.75 مقابل الدولار (مؤسسة النقد السعودي — SAMA)
export const SAR_TO_USD = 1 / 3.75;

// الأسعار الاحتياطية: 1 USD = X (تُحدَّث من API عند التحميل)
// العملات المثبتة بقيمها الرسمية الثابتة:
//   SAR = 3.75 (SAMA)
//   AED = 3.6725 (CBUAE)
//   QAR = 3.64 (QCB)
//   BHD = 0.376 (CBB)
//   OMR = 0.3845 (CBO)
//   KWD متحرك (تقريبي)
export const FALLBACK_RATES: Record<CurrencyCode, number> = {
  SAR: 3.75,
  USD: 1,
  AED: 3.6725,
  KWD: 0.3067,
  QAR: 3.64,
  BHD: 0.376,
  OMR: 0.3845,
};

/**
 * تنسيق العملة — يستقبل مبلغاً بالريال السعودي (SAR - قاعدة التخزين في DB)
 * يحوّله إلى الدولار (العملة المرجعية) ثم إلى العملة الهدف
 * SAR → USD → Target
 */
export function formatCurrency(
  amountSAR: number,
  currency: CurrencyCode = "USD",
  rates: Record<CurrencyCode, number> = FALLBACK_RATES
): string {
  if (typeof amountSAR !== "number" || isNaN(amountSAR)) return "—";

  const amountUSD = amountSAR * SAR_TO_USD;
  const rate = rates[currency] || 1;
  const converted = amountUSD * rate;
  const info = CURRENCIES[currency];

  try {
    const formatted = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: info.decimals,
      maximumFractionDigits: info.decimals,
    }).format(converted);
    return `${formatted} ${info.symbol}`;
  } catch {
    return `${converted.toFixed(info.decimals)} ${info.symbol}`;
  }
}

/** تحويل بسيط (بدون تنسيق) SAR → USD → Target */
export function convertAmount(
  amountSAR: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number> = FALLBACK_RATES
): number {
  const amountUSD = amountSAR * SAR_TO_USD;
  return amountUSD * (rates[currency] || 1);
}

export type ExchangeRateSource = "live" | "mixed" | "fallback";

export interface ExchangeRateSnapshot {
  rates: Record<CurrencyCode, number>;
  source: ExchangeRateSource;
  fetchedAt: string;
}

/** جلب أسعار موثوقة والتحقق منها، مع توثيق استخدام القيم الاحتياطية. */
export async function fetchExchangeRatesDetailed(): Promise<ExchangeRateSnapshot> {
  const fetchedAt = new Date().toISOString();

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error("Exchange-rate provider returned a non-2xx response");

    const data = await res.json();
    if (data?.result !== "success" || !data?.rates || typeof data.rates !== "object") {
      throw new Error("Exchange-rate provider returned an invalid payload");
    }

    const rates: Record<CurrencyCode, number> = { ...FALLBACK_RATES };
    let liveCount = 0;

    (Object.keys(CURRENCIES) as CurrencyCode[]).forEach((code) => {
      const candidate = data.rates[code];
      if (typeof candidate === "number" && Number.isFinite(candidate) && candidate > 0) {
        rates[code] = candidate;
        liveCount += 1;
      }
    });

    const total = Object.keys(CURRENCIES).length;
    return {
      rates,
      source: liveCount === total ? "live" : liveCount > 0 ? "mixed" : "fallback",
      fetchedAt,
    };
  } catch (error) {
    console.error(
      "[currency] live exchange-rate fetch failed; using documented fallback rates:",
      error instanceof Error ? error.message : String(error)
    );
    return {
      rates: { ...FALLBACK_RATES },
      source: "fallback",
      fetchedAt,
    };
  }
}

/** واجهة التوافق المستخدمة في واجهة العميل. */
export async function fetchExchangeRates(): Promise<Record<CurrencyCode, number>> {
  const snapshot = await fetchExchangeRatesDetailed();
  return snapshot.rates;
}
