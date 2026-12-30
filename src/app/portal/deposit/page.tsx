"use client";

import "@/lib/sync-bus";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Info, Building2, Bitcoin,
  X, Wallet, CheckCircle2, ChevronDown,
} from "lucide-react";
import {
  CURRENCIES,
  CurrencyCode,
  SAR_TO_USD,
  FALLBACK_RATES,
} from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";

const CRYPTOS = [
  { id: "usdt-trc20", n: "USDT", network: "TRC20", cu: "USDT", address: "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE", eta: "5-15 دقيقة", min: 10, max: 100000 },
  { id: "usdt-erc20", n: "USDT", network: "ERC20", cu: "USDT", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb", eta: "10-30 دقيقة", min: 20, max: 100000 },
  { id: "usdt-bep20", n: "USDT", network: "BEP20", cu: "USDT", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb", eta: "5-15 دقيقة", min: 1, max: 1000 },
  { id: "btc", n: "BTC", network: "Bitcoin", cu: "BTC", address: "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq", eta: "10-60 دقيقة", min: 0.0005, max: 5 },
  { id: "eth", n: "ETH", network: "ERC20", cu: "ETH", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb", eta: "5-15 دقيقة", min: 0.01, max: 50 },
  { id: "bnb", n: "BNB", network: "BEP20", cu: "BNB", address: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb", eta: "5-15 دقيقة", min: 0.1, max: 100 },
];

const CRYPTO_PLATFORMS = ["Binance", "MEXC", "Bybit", "OKX", "KuCoin", "Gate.io"];

type BrandMeta = {
  slug: string;
  hex: string;
  bg: string;
  text: string;
  initial: string;
};

const PLATFORM_BRANDS: Record<string, BrandMeta> = {
  Binance: { slug: "binance", hex: "F0B90B", bg: "#F0B90B", text: "#0B0E11", initial: "B" },
  MEXC: { slug: "", hex: "00B897", bg: "#00B897", text: "#FFFFFF", initial: "M" },
  Bybit: { slug: "bybit", hex: "F7A600", bg: "#F7A600", text: "#FFFFFF", initial: "B" },
  OKX: { slug: "okx", hex: "000000", bg: "#000000", text: "#FFFFFF", initial: "O" },
  KuCoin: { slug: "kucoin", hex: "24AE8F", bg: "#24AE8F", text: "#FFFFFF", initial: "K" },
  "Gate.io": { slug: "gate", hex: "2354E6", bg: "#2354E6", text: "#FFFFFF", initial: "G" },
};

const CRYPTO_BRANDS: Record<string, BrandMeta> = {
  USDT: { slug: "tether", hex: "26A17B", bg: "#26A17B", text: "#FFFFFF", initial: "₮" },
  BTC: { slug: "bitcoin", hex: "F7931A", bg: "#F7931A", text: "#FFFFFF", initial: "₿" },
  ETH: { slug: "ethereum", hex: "627EEA", bg: "#627EEA", text: "#FFFFFF", initial: "Ξ" },
  BNB: { slug: "bnb", hex: "F0B90B", bg: "#F0B90B", text: "#0B0E11", initial: "B" },
};

const CURRENCY_FLAGS: Record<string, string> = {
  SAR: "sa",
  AED: "ae",
  KWD: "kw",
  QAR: "qa",
  BHD: "bh",
  OMR: "om",
  USD: "us",
  EUR: "eu",
  GBP: "gb",
};

const CRYPTO_USD_RATES: Record<string, number> = {
  USDT: 1,
  BTC: 65000,
  ETH: 3500,
  BNB: 6,
};

const CRYPTO_DECIMALS: Record<string, number> = {
  USDT: 3,
  BTC: 6,
  ETH: 6,
  BNB: 6,
};

type SenderBankCountry =
  | "السعودية"
  | "الإمارات"
  | "الكويت"
  | "قطر"
  | "البحرين"
  | "عُمان";

const SENDER_BANKS: {
  country: string;
  banks: string[];
}[] = [
  {
    country: "السعودية",
    banks: [
      "البنك الأهلي السعودي",
      "مصرف الراجحي",
      "بنك الرياض",
      "البنك السعودي الأول",
      "مصرف الإنماء",
      "البنك العربي الوطني",
      "البنك السعودي الفرنسي",
      "البنك السعودي للاستثمار",
      "بنك الجزيرة",
      "بنك البلاد",
      "بنك الخليج الدولي - السعودية",
      "بنك إس تي سي",
      "بنك فيجن",
    ],
  },
  {
    country: "الإمارات",
    banks: [
      "بنك الإمارات دبي الوطني",
      "بنك أبوظبي الأول",
      "بنك أبوظبي التجاري",
      "بنك دبي الإسلامي",
      "الإمارات الإسلامي",
      "بنك المشرق",
      "مصرف أبوظبي الإسلامي",
      "مصرف الشارقة الإسلامي",
      "بنك رأس الخيمة الوطني",
      "بنك الفجيرة الوطني",
      "بنك أم القيوين الوطني",
      "بنك عجمان",
      "البنك التجاري الدولي",
      "بنك الشارقة",
      "بنك Wio",
    ],
  },
  {
    country: "الكويت",
    banks: [
      "بنك الكويت الوطني",
      "البنك التجاري الكويتي",
      "بنك الخليج",
      "البنك الأهلي الكويتي",
      "بنك برقان",
      "بيت التمويل الكويتي",
      "بنك بوبيان",
      "بنك الكويت الدولي",
      "بنك وربة",
    ],
  },
  {
    country: "قطر",
    banks: [
      "بنك قطر الوطني",
      "البنك التجاري القطري",
      "بنك الدوحة",
      "مصرف قطر الإسلامي",
      "البنك الأهلي القطري",
      "بنك قطر الدولي الإسلامي",
      "مصرف الريان",
      "بنك دخان",
      "بنك قطر للتنمية",
    ],
  },
  {
    country: "البحرين",
    banks: [
      "بنك البحرين الوطني",
      "بنك البحرين والكويت",
      "بنك السلام",
      "بنك البحرين الإسلامي",
      "بنك الخليج الدولي",
      "بنك الإثمار",
      "بنك البركة الإسلامي",
      "البنك الأهلي المتحد",
    ],
  },
  {
    country: "عُمان",
    banks: [
      "بنك مسقط",
      "بنك ظفار",
      "البنك الوطني العُماني",
      "بنك عُمان العربي",
      "صحار الدولي",
      "البنك الأهلي",
      "بنك نزوى",
      "بنك العز الإسلامي",
      "بنك الاستثمار العُماني",
    ],
  },
];

const SENDER_COUNTRY_FLAGS: Record<SenderBankCountry, string> = {
  السعودية: "sa",
  الإمارات: "ae",
  الكويت: "kw",
  قطر: "qa",
  البحرين: "bh",
  عُمان: "om",
};

function CountryFlag({
  code,
  className = "h-5 w-7",
}: {
  code: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`${className} inline-flex shrink-0 items-center justify-center rounded-sm border border-slate-200 bg-slate-50 text-[9px] font-bold text-slate-500`}
      >
        {code.toUpperCase()}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://flagcdn.com/${code.toLowerCase()}.svg`}
      alt={`علم ${code.toUpperCase()}`}
      className={`${className} shrink-0 rounded-sm border border-slate-200 object-cover`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function getCurrencyDecimals(code: string): number {
  if (code === "KWD" || code === "BHD" || code === "OMR") return 3;
  return 2;
}

function fmt2(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtCrypto(n: number, code: string): string {
  if (!Number.isFinite(n)) return "—";
  const d = CRYPTO_DECIMALS[code] ?? 6;
  return n.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

function genRef() {
  const s = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let r = "";
  for (let i = 0; i < 6; i++) {
    r += s[Math.floor(Math.random() * s.length)];
  }
  return "REF-" + new Date().getFullYear() + "-" + r;
}

function BrandIcon({
  brand,
  size = "md",
}: {
  brand: BrandMeta;
  size?: "sm" | "md";
}) {
  const [failed, setFailed] = useState(false);
  const dim = size === "sm" ? "h-5 w-5" : "h-7 w-7";
  const txt = size === "sm" ? "text-[10px]" : "text-xs";

  if (failed || !brand.slug) {
    return (
      <span
        style={{ backgroundColor: brand.bg, color: brand.text }}
        className={`${dim} ${txt} inline-flex shrink-0 items-center justify-center rounded-md font-bold`}
      >
        {brand.initial}
      </span>
    );
  }

  return (
    <span
      className={`${dim} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-slate-200`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://cdn.simpleicons.org/${brand.slug}/${brand.hex}`}
        alt=""
        className="h-[72%] w-[72%] object-contain"
        onError={() => setFailed(true)}
        loading="lazy"
      />
    </span>
  );
}

type IconOption = {
  value: string;
  label: string;
  icon: ReactNode;
};

function IconSelect({
  value,
  onChange,
  placeholder,
  options,
  accent = "amber",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: IconOption[];
  accent?: "amber" | "emerald";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClick);
      return () => document.removeEventListener("mousedown", handleClick);
    }
  }, [open]);

  const selected = options.find((o) => o.value === value);

  const focus =
    accent === "amber"
      ? "focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
      : "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  const hover =
    accent === "amber" ? "hover:bg-amber-50" : "hover:bg-emerald-50";

  const active = accent === "amber" ? "bg-amber-50" : "bg-emerald-50";
  const check = accent === "amber" ? "text-amber-600" : "text-emerald-600";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition ${focus}`}
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2">
            {selected.icon}
            <span className="truncate font-medium">{selected.label}</span>
          </span>
        ) : (
          <span className="text-slate-400">{placeholder}</span>
        )}

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2 px-3 py-2.5 text-right text-sm transition ${hover} ${
                opt.value === value ? `${active} font-bold` : ""
              }`}
            >
              {opt.icon}

              <span className="flex-1 truncate">{opt.label}</span>

              {opt.value === value && (
                <CheckCircle2 className={`h-4 w-4 ${check}`} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type Pending = {
  displayAmount: string;
  targetAmount: string;
  destination: string;
  destinationLabel: string;
  channel: string;
  channelLabel: string;
  eta: string;
  amountSAR: number;
  note: string;
  holder: string;
  ref: string;
  txRef: string;
  details: {
    destinationName: string;
    destinationType: "bank" | "platform" | "manual";
    destinationCategory: string;
    cryptoOptionId?: string;
    originalAmount: number;
    destinationPlatformName?: string;
    currency: string;
    accountHolder: string;
    destinationWalletAddress?: string;
    network?: string;
    transferReference?: string;
    requestReference: string;
    amount: string;
    note: string;
    senderBankCountry?: string;
    senderBankName?: string;
  };
};

export default function DepositPage() {
  const router = useRouter();
  const { format: money, currency, rates } = useCurrency();

  const [depositMethod, setDepositMethod] = useState<"bank" | "crypto" | "">("");
  const [targetId, setTargetId] = useState("");
  const [destinationPlatformName, setDestinationPlatformName] = useState("");
  const [senderCountry, setSenderCountry] = useState<SenderBankCountry | "">("");
  const [senderBankName, setSenderBankName] = useState("");
  const [amount, setAmount] = useState("");
  const [amountCurrency, setAmountCurrency] = useState<CurrencyCode>(currency);
  const [txRef, setTxRef] = useState("");
  const [holder, setHolder] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refCode] = useState(genRef());
  const [pending, setPending] = useState<Pending | null>(null);

  const selCrypto = CRYPTOS.find((c) => c.id === targetId);
  const isCrypto = depositMethod === "crypto";

  const currencyOptions = Object.keys(CURRENCIES) as CurrencyCode[];

  const currentSenderBanks =
    SENDER_BANKS.find((s) => s.country === senderCountry)?.banks ?? [];

  const senderCountryLabel = senderCountry;

  const countryOptions: IconOption[] = SENDER_BANKS.map((s) => ({
    value: s.country,
    label: s.country,
    icon: (
      <CountryFlag
        code={SENDER_COUNTRY_FLAGS[s.country as SenderBankCountry]}
      />
    ),
  }));

  // ✅ مزامنة عملة المبلغ مع عملة حساب المستثمر عند تحميلها من الخادم
  useEffect(() => {
    setAmountCurrency(currency);
  }, [currency]);

  useEffect(() => {
    fetch("/api/portal/data")
      .then((r) => {
        if (!r.ok) throw new Error("تعذر تحميل بيانات المستثمر");
        return r.json();
      })
      .then((d) => {
        if (d?.investor?.name) {
          setHolder((prev) => prev || d.investor.name);
        }
      })
      .catch(() => {});
  }, []);

  function displayToCrypto(d: number, code: string): number {
    const rate =
      rates[amountCurrency] || FALLBACK_RATES[amountCurrency] || 1;

    return (d / rate) / (CRYPTO_USD_RATES[code] || 1);
  }

  function amountToSAR(
    value: number,
    fromCurrency: CurrencyCode
  ): number {
    const rate = rates[fromCurrency] || FALLBACK_RATES[fromCurrency];

    if (!Number.isFinite(rate) || rate <= 0) return Number.NaN;

    return (
      Math.round(
        (((value / rate) / SAR_TO_USD) + Number.EPSILON) * 100
      ) / 100
    );
  }

  function cryptoToSAR(amt: number, code: string): number {
    return (
      (amt * (CRYPTO_USD_RATES[code] || 1)) / SAR_TO_USD
    );
  }

  function prepareSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!depositMethod) {
      return setError("اختر طريقة الإيداع");
    }

    if (isCrypto) {
      if (!destinationPlatformName) {
        return setError("اختر منصة الإرسال");
      }

      if (!targetId) {
        return setError("اختر العملة والشبكة");
      }
    } else {
      if (!senderCountry) {
        return setError("اختر دولة بنك الإرسال");
      }

      if (!senderBankName) {
        return setError("اختر اسم البنك الذي سترسل منه");
      }
    }

    const n = Number(amount);

    if (!Number.isFinite(n) || n <= 0) {
      return setError("أدخل مبلغاً صحيحاً");
    }

    if (!holder.trim()) {
      return setError("أدخل اسمك كمُرسِل للمطابقة");
    }

    const inputDecimals = getCurrencyDecimals(amountCurrency);

    if (Number(n.toFixed(inputDecimals)) !== n) {
      return setError(
        `المبلغ يتجاوز دقة العملة ${amountCurrency} المسموحة (${inputDecimals} منازل عشرية)`
      );
    }

    let amountSAR = 0;
    let originalAmount = n;
    let targetAmount = "";
    let channel = "";
    let channelLabel = "";
    let destination = "";
    let destinationLabel = "";
    let eta = "";

    if (isCrypto && selCrypto) {
      const decimals = CRYPTO_DECIMALS[selCrypto.cu] ?? 6;

      const nCu = Number(
        displayToCrypto(n, selCrypto.cu).toFixed(decimals)
      );

      originalAmount = nCu;

      if (nCu < selCrypto.min) {
        return setError(
          `الحد الأدنى: ${money(
            cryptoToSAR(selCrypto.min, selCrypto.cu)
          )} (≈ ${fmtCrypto(selCrypto.min, selCrypto.cu)} ${selCrypto.cu})`
        );
      }

      if (nCu > selCrypto.max) {
        return setError(
          `الحد الأقصى: ${money(
            cryptoToSAR(selCrypto.max, selCrypto.cu)
          )} (≈ ${fmtCrypto(selCrypto.max, selCrypto.cu)} ${selCrypto.cu})`
        );
      }

      amountSAR = cryptoToSAR(nCu, selCrypto.cu);
      targetAmount = `${fmtCrypto(nCu, selCrypto.cu)} ${selCrypto.cu}`;
      channel = selCrypto.network;
      channelLabel = "الشبكة";
      destination = selCrypto.address;
      destinationLabel = "عنوان الإرسال";
      eta = selCrypto.eta;
    } else if (!isCrypto) {
      amountSAR = amountToSAR(n, amountCurrency);

      if (!Number.isFinite(amountSAR) || amountSAR <= 0) {
        return setError("تعذر حساب قيمة التحويل. تحقق من أسعار الصرف.");
      }

      originalAmount = n;
      targetAmount = `${fmt2(n)} ${amountCurrency}`;
      channel = senderBankName;
      channelLabel = "البنك المُرسِل";
      destination = "";
      destinationLabel = "";
      eta = "يُحدَّد بعد الموافقة";
    } else {
      return setError(
        "الوجهة المختارة غير صالحة. اختر الوجهة مرة أخرى."
      );
    }

    if (!Number.isFinite(amountSAR) || amountSAR <= 0) {
      return setError("قيمة الإيداع المحسوبة غير صحيحة.");
    }

    setPending({
      displayAmount: `≈ ${fmt2(amountSAR)} SAR`,
      targetAmount,
      destination,
      destinationLabel,
      channel,
      channelLabel,
      eta,
      amountSAR,
      note: note.trim(),
      holder: holder.trim(),
      ref: refCode,
      txRef: txRef.trim(),
      details: {
        destinationName: isCrypto ? destinationPlatformName : "",
        destinationType: isCrypto ? "platform" : "manual",
        destinationCategory: isCrypto ? "crypto" : "bank",
        originalAmount,
        ...(selCrypto ? { cryptoOptionId: selCrypto.id } : {}),
        ...(isCrypto ? { destinationPlatformName } : {}),
        currency: isCrypto
          ? (selCrypto?.cu ?? "")
          : amountCurrency,
        accountHolder: holder.trim(),
        ...(selCrypto
          ? {
              destinationWalletAddress: selCrypto.address,
              network: selCrypto.network,
            }
          : {}),
        ...(!isCrypto
          ? {
              senderBankCountry: senderCountryLabel,
              senderBankName,
            }
          : {}),
        ...(txRef.trim()
          ? { transferReference: txRef.trim() }
          : {}),
        requestReference: refCode,
        amount: targetAmount,
        note: note.trim(),
      },
    });
  }

  async function executeSubmit() {
    if (!pending || loading) return;

    setLoading(true);
    setError("");

    try {
      const r = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "deposit",
          amount: pending.amountSAR,
          note: pending.note,
          details: pending.details,
        }),
      });

      const d = await r.json();

      if (!r.ok) {
        throw new Error(d.error || "فشل إرسال طلب الإيداع");
      }

      router.push("/portal/requests");
    } catch (er: unknown) {
      const message =
        er instanceof Error
          ? er.message
          : "حدث خطأ أثناء إرسال الطلب";

      setError(message);
      setPending(null);
      setLoading(false);
    }
  }

  let rateLine = "";

  if (isCrypto && selCrypto) {
    const r = CRYPTO_USD_RATES[selCrypto.cu];

    rateLine =
      r === 1
        ? `1 ${selCrypto.cu} = 1 USD`
        : `1 ${selCrypto.cu} = ${r.toLocaleString("en-US")} USD · 1 USD ≈ ${(1 / r).toFixed(8)} ${selCrypto.cu}`;
  }

  const amountDecimals = getCurrencyDecimals(amountCurrency);
  const amountStep = String(1 / Math.pow(10, amountDecimals));
  const amountPlaceholder = "0." + "0".repeat(amountDecimals);

  const submitDisabled =
    loading ||
    !depositMethod ||
    (isCrypto
      ? !targetId || !destinationPlatformName
      : !senderCountry || !senderBankName);

  const platformOptions: IconOption[] = CRYPTO_PLATFORMS.map((p) => ({
    value: p,
    label: p,
    icon: <BrandIcon brand={PLATFORM_BRANDS[p]} size="sm" />,
  }));

  const cryptoOptions: IconOption[] = CRYPTOS.map((c) => ({
    value: c.id,
    label: `${c.n} — ${c.network}`,
    icon: <BrandIcon brand={CRYPTO_BRANDS[c.cu]} size="sm" />,
  }));

  const selectedCurrencyFlag = CURRENCY_FLAGS[amountCurrency];

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <Link
        href="/portal/dashboard"
        className="inline-flex items-center gap-1 text-sm text-slate-600 transition hover:text-emerald-600"
      >
        ← رجوع للوحة التحكم
      </Link>

      <div className="card mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-on-brand shadow-sm">
              <Wallet className="h-5 w-5" />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                طلب إيداع جديد
              </h1>

              <p className="mt-0.5 text-sm text-slate-500">
                أضف مبلغاً إلى محفظتك الاستثمارية بأمان
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 px-3 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              رقم الطلب
            </div>

            <div className="font-mono text-sm font-bold text-slate-900">
              {refCode}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={prepareSubmit} className="mt-4 space-y-4">
        <section className="card p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-on-brand">
              1
            </span>

            <h2 className="text-sm font-bold text-slate-900">
              اختر طريقة الإيداع المناسبة
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setDepositMethod("bank");
                setTargetId("");
                setDestinationPlatformName("");
                setSenderCountry("");
                setSenderBankName("");
                setError("");
              }}
              className={`group relative overflow-hidden rounded-xl border-2 p-4 text-right transition-all ${
                depositMethod === "bank"
                  ? "border-emerald-500 bg-emerald-50 shadow-sm"
                  : "border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition ${
                    depositMethod === "bank"
                      ? "bg-brand-600 text-on-brand"
                      : "bg-slate-100 text-slate-500 group-hover:bg-brand-50 group-hover:text-brand-600"
                  }`}
                >
                  <Building2 className="h-5 w-5" />
                </div>

                <div>
                  <span className="block text-sm font-bold text-slate-900">
                    حسابات بنكية
                  </span>

                  <span className="mt-0.5 block text-xs text-slate-500">
                    إيداع عن طريق التحويل البنكي
                  </span>
                </div>
              </div>

              {depositMethod === "bank" && (
                <CheckCircle2 className="absolute left-3 top-3 h-4 w-4 text-brand-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setDepositMethod("crypto");
                setTargetId("");
                setDestinationPlatformName("");
                setSenderCountry("");
                setSenderBankName("");
                setError("");
              }}
              className={`group relative overflow-hidden rounded-xl border-2 p-4 text-right transition-all ${
                depositMethod === "crypto"
                  ? "border-amber-500 bg-amber-50 shadow-sm"
                  : "border-slate-200 bg-white hover:border-amber-300 hover:shadow-sm"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition ${
                    depositMethod === "crypto"
                      ? "bg-amber-500 text-white"
                      : "bg-slate-100 text-slate-500 group-hover:bg-amber-100 group-hover:text-amber-600"
                  }`}
                >
                  <Bitcoin className="h-5 w-5" />
                </div>

                <div>
                  <span className="block text-sm font-bold text-slate-900">
                    عملات رقمية
                  </span>

                  <span className="mt-0.5 block text-xs text-slate-500">
                    منصات وشبكات
                  </span>
                </div>
              </div>

              {depositMethod === "crypto" && (
                <CheckCircle2 className="absolute left-3 top-3 h-4 w-4 text-amber-600" />
              )}
            </button>
          </div>
        </section>

        {depositMethod === "bank" && (
          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-on-brand">
                2
              </span>

              <h2 className="text-sm font-bold text-slate-900">
                بيانات التحويل البنكي
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  دولة بنك الإرسال
                </label>

                <IconSelect
                  value={senderCountry}
                  onChange={(v) => {
                    setSenderCountry(v as SenderBankCountry | "");
                    setSenderBankName("");
                    setError("");
                  }}
                  placeholder="— اختر الدولة —"
                  options={countryOptions}
                  accent="emerald"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  اسم البنك الذي سترسل منه
                </label>

                <select
                  value={senderBankName}
                  onChange={(e) => {
                    setSenderBankName(e.target.value);
                    setError("");
                  }}
                  disabled={!senderCountry}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">
                    {senderCountry
                      ? "— اختر البنك من القائمة —"
                      : "اختر الدولة أولاً"}
                  </option>

                  {currentSenderBanks.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>
        )}

        {depositMethod === "crypto" && (
          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                2
              </span>

              <h2 className="text-sm font-bold text-slate-900">
                بيانات التحويل الرقمي
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  منصة الإرسال
                </label>

                <IconSelect
                  value={destinationPlatformName}
                  onChange={(v) => {
                    setDestinationPlatformName(v);
                    setError("");
                  }}
                  placeholder="— اختر منصة الإرسال —"
                  options={platformOptions}
                  accent="amber"
                />

                <p className="mt-1 text-xs text-slate-500">
                  اختر المنصة التي سترسل منها العملة الرقمية.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  العملة والشبكة
                </label>

                <IconSelect
                  value={targetId}
                  onChange={(v) => {
                    setTargetId(v);
                    setError("");
                  }}
                  placeholder="— اختر العملة والشبكة —"
                  options={cryptoOptions}
                  accent="amber"
                />
              </div>
            </div>
          </section>
        )}

        <section className="card p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-on-brand">
              3
            </span>

            <h2 className="text-sm font-bold text-slate-900">
              مبلغ الإيداع
            </h2>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700">
                مبلغ التحويل
              </label>

              <div className="relative flex items-center gap-2 rounded-lg border border-slate-300 bg-white py-1 pl-2 pr-2.5">
                {selectedCurrencyFlag && (
                  <CountryFlag
                    code={selectedCurrencyFlag}
                    className="h-4 w-6"
                  />
                )}

                <select
                  value={amountCurrency}
                  onChange={(e) =>
                    setAmountCurrency(e.target.value as CurrencyCode)
                  }
                  aria-label="اختيار عملة المبلغ"
                  className="appearance-none bg-transparent py-0.5 pl-5 text-xs font-bold text-slate-900 outline-none"
                >
                  {currencyOptions.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>

                <ChevronDown className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="relative">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step={amountStep}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={amountPlaceholder}
                className="w-full rounded-xl border-2 border-slate-200 bg-slate-50/60 py-4 pl-24 pr-4 text-right text-2xl font-bold tabular-nums text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />

              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center gap-1.5 text-sm font-bold text-slate-500">
                {selectedCurrencyFlag && (
                  <CountryFlag
                    code={selectedCurrencyFlag}
                    className="h-4 w-6"
                  />
                )}

                <span>{amountCurrency}</span>
              </span>
            </div>

            {rateLine && (
              <p className="mt-1 text-[11px] text-slate-500">
                {rateLine}
              </p>
            )}
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-on-brand">
              4
            </span>

            <h2 className="text-sm font-bold text-slate-900">
              بيانات المُرسِل
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                اسمك كمُرسِل (للمطابقة)
              </label>

              <input
                value={holder}
                onChange={(e) => setHolder(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                ملاحظة (اختياري)
              </label>

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />

          <span>
            سيتم مراجعة الطلب ومطابقته مع الحوالة قبل إضافة الرصيد إلى محفظتك.
          </span>
        </div>

        <button
          type="submit"
          disabled={submitDisabled}
          className="w-full rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-on-brand shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "جارٍ الإرسال..." : "تأكيد طلب الإيداع"}
        </button>
      </form>

      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">
                مراجعة طلب الإيداع
              </h2>

              <button
                type="button"
                onClick={() => !loading && setPending(null)}
                disabled={loading}
                className="rounded-lg p-1 transition hover:bg-surface-muted disabled:opacity-50"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5 text-ink-secondary" />
              </button>
            </div>

            <div className="space-y-3 rounded-xl bg-surface-muted p-4 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">ستُرسل:</span>

                <strong className="tabular-nums text-ink">
                  {pending.targetAmount}
                </strong>
              </div>

              <div className="flex justify-between gap-2">
                <span className="flex items-center gap-1 text-ink-secondary">
                  <Wallet className="h-3.5 w-3.5" />
                  سيُضاف لمحفظتك:
                </span>

                <strong className="tabular-nums text-brand-500">
                  {pending.displayAmount}
                </strong>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">المُرسِل:</span>

                <strong className="text-ink">
                  {pending.holder}
                </strong>
              </div>

              {pending.details.senderBankName && (
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">بنك الإرسال:</span>

                  <strong className="text-end text-ink">
                    {pending.details.senderBankName}

                    {pending.details.senderBankCountry
                      ? ` — ${pending.details.senderBankCountry}`
                      : ""}
                  </strong>
                </div>
              )}

              {pending.destination && (
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">
                    {pending.channelLabel}:
                  </span>

                  <strong className="text-ink">
                    {pending.channel}
                  </strong>
                </div>
              )}

              {pending.destination && pending.destinationLabel && (
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0 text-ink-secondary">
                    {pending.destinationLabel}:
                  </span>

                  <strong
                    className="break-all text-end font-mono text-[11px] text-ink"
                    dir="ltr"
                  >
                    {pending.destination}
                  </strong>
                </div>
              )}

              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">رقم المرجع:</span>

                <strong className="font-mono text-[11px] text-ink">
                  {pending.ref}
                </strong>
              </div>

              {pending.txRef && (
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0 text-ink-secondary">
                    رقم الحوالة:
                  </span>

                  <strong
                    className="break-all text-end font-mono text-[11px] text-ink"
                    dir="ltr"
                  >
                    {pending.txRef}
                  </strong>
                </div>
              )}

              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">الوقت المتوقع:</span>

                <strong className="text-ink">
                  {pending.eta}
                </strong>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg border border-line bg-surface-muted p-3 text-[11px] leading-relaxed text-ink-secondary">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />

              <span>
                المبلغ المعروض تقديري؛ يعتمد الخادم سعر الصرف المثبت عند الإرسال.
              </span>
            </div>

            {error && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                disabled={loading}
                className="flex-1 rounded-xl border border-line-strong bg-surface py-2.5 text-sm font-bold text-ink-secondary transition hover:bg-surface-muted disabled:opacity-50"
              >
                رجوع
              </button>

              <button
                type="button"
                onClick={executeSubmit}
                disabled={loading}
                className="flex-1 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-on-brand transition hover:bg-brand-700 disabled:opacity-50"
              >
                {loading ? "جارٍ الإرسال..." : "تأكيد نهائي"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
