"use client";

import "@/lib/sync-bus";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Wallet,
  Building2,
  Coins,
  AlertTriangle,
  Loader2,
  ChevronLeft,
  ChevronDown,
  ShieldAlert,
  Copy,
  Check,
  CheckCircle2,
  Info,
} from "lucide-react";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import { SAR_TO_USD } from "@/lib/currency";
import { cn } from "@/lib/utils";

type SavedBank = {
  id: string;
  bankName: string;
  accountHolder: string;
  iban: string;
  isDefault: boolean;
  isActive: boolean;
};

type CryptoOption = {
  id: string;
  currency: string;
  network: string;
  min: number;
  max: number;
  decimals: number;
  usdRate: number;
  eta: string;
  isActive?: boolean;
  withdrawEnabled?: boolean;
};

const CRYPTOS = [
  { id: "usdt-trc20", n: "USDT", network: "TRC20", cu: "USDT", eta: "5-15 دقيقة", min: 10, max: 100000 },
  { id: "usdt-erc20", n: "USDT", network: "ERC20", cu: "USDT", eta: "10-30 دقيقة", min: 20, max: 100000 },
  { id: "usdt-bep20", n: "USDT", network: "BEP20", cu: "USDT", eta: "5-15 دقيقة", min: 1, max: 1000 },
  { id: "btc", n: "BTC", network: "Bitcoin", cu: "BTC", eta: "10-60 دقيقة", min: 0.0005, max: 5 },
  { id: "eth", n: "ETH", network: "ERC20", cu: "ETH", eta: "5-15 دقيقة", min: 0.01, max: 50 },
  { id: "bnb", n: "BNB", network: "BEP20", cu: "BNB", eta: "5-15 دقيقة", min: 0.1, max: 100 },
];

const CRYPTO_USD_RATES: Record<string, number> = {
  USDT: 1,
  BTC: 65000,
  ETH: 3500,
  BNB: 600,
};

const CRYPTO_DECIMALS: Record<string, number> = {
  USDT: 3,
  BTC: 6,
  ETH: 6,
  BNB: 6,
};

type BrandMeta = {
  slug: string;
  hex: string;
  bg: string;
  text: string;
  initial: string;
};

const CRYPTO_BRANDS: Record<string, BrandMeta> = {
  USDT: { slug: "tether", hex: "26A17B", bg: "#26A17B", text: "#FFFFFF", initial: "₮" },
  BTC: { slug: "bitcoin", hex: "F7931A", bg: "#F7931A", text: "#FFFFFF", initial: "₿" },
  ETH: { slug: "ethereum", hex: "627EEA", bg: "#627EEA", text: "#FFFFFF", initial: "Ξ" },
  BNB: { slug: "bnb", hex: "F0B90B", bg: "#F0B90B", text: "#0B0E11", initial: "B" },
};

const FALLBACK_CRYPTOS: CryptoOption[] = CRYPTOS.map((c) => ({
  id: c.id,
  currency: c.cu,
  network: c.network,
  min: c.min,
  max: c.max,
  decimals: CRYPTO_DECIMALS[c.cu] ?? 6,
  usdRate: CRYPTO_USD_RATES[c.cu] ?? 1,
  eta: c.eta,
  isActive: true,
  withdrawEnabled: true,
}));

function getBrand(currency: string): BrandMeta {
  return (
    CRYPTO_BRANDS[currency.toUpperCase()] || {
      slug: "",
      hex: "64748B",
      bg: "#64748B",
      text: "#FFFFFF",
      initial: currency.slice(0, 1) || "?",
    }
  );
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

function detectCurrency(iban: string): string | null {
  const clean = (iban || "").replace(/\s+/g, "").toUpperCase();
  const map: Record<string, string> = {
    SA: "SAR",
    AE: "AED",
    QA: "QAR",
    KW: "KWD",
    BH: "BHD",
    OM: "OMR",
    PA: "USD",
  };
  return map[clean.slice(0, 2)] || null;
}

function toSAR(
  amount: number,
  currencyCode: string,
  rates: Record<string, number>
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (currencyCode === "SAR") return amount;
  const rate = rates[currencyCode] || 0;
  if (!rate) return 0;
  return amount / rate / SAR_TO_USD;
}

function fmt(n: number, d = 2): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

type Pending = {
  method: "bank" | "crypto";
  destinationId: string;
  originalAmount: number;
  displayAmount: string;
  amountSAR: number;
  currency: string;
  destinationName: string;
  walletAddress?: string;
  network?: string;
  accountHolder: string;
  iban?: string;
  requestReference: string;
  note: string;
  eta: string;
};

export default function WithdrawPage() {
  const router = useRouter();
  const { rates, format: formatCurrency } = useCurrency();
  const { language } = usePreferences();
  const isAr = language === "ar";

  const money = (value: number) => {
    let formatted = formatCurrency(Number(value) || 0);
    if (formatted === "—") return formatted;
    if (!isAr) {
      formatted = formatted
        .replace(/ر\.?\s*س/g, "SAR")
        .replace(/ريال سعودي/g, "SAR");
    }
    return formatted;
  };

  const sarLabel = isAr ? "ر.س" : "SAR";

  const [bankAccounts, setBankAccounts] = useState<SavedBank[]>([]);
  const [cryptoOptions, setCryptoOptions] = useState<CryptoOption[]>(FALLBACK_CRYPTOS);
  const [balance, setBalance] = useState<number | null>(null);
  const [kycStatus, setKycStatus] = useState("not_required");
  const [investorName, setInvestorName] = useState("");

  const [method, setMethod] = useState<"bank" | "crypto">("bank");
  const [selectedBankId, setSelectedBankId] = useState("");
  const [selectedCryptoId, setSelectedCryptoId] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [holder, setHolder] = useState("");
  const [amount, setAmount] = useState("");
  const [txRef, setTxRef] = useState("");
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [copied, setCopied] = useState("");

  const selectedBank = bankAccounts.find((b) => b.id === selectedBankId);
  const selectedCrypto = cryptoOptions.find((c) => c.id === selectedCryptoId);

  const destCurrency =
    method === "bank"
      ? selectedBank
        ? detectCurrency(selectedBank.iban)
        : null
      : selectedCrypto?.currency || null;

  useEffect(() => {
    fetch("/api/payment-catalog", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const raw = Array.isArray(d)
          ? d
          : Array.isArray(d?.methods)
            ? d.methods
            : Array.isArray(d?.paymentMethods)
              ? d.paymentMethods
              : [];

        const remoteCryptos: CryptoOption[] = raw
          .filter(
            (item: any) =>
              item &&
              item.isActive !== false &&
              item.withdrawEnabled !== false &&
              item.currency &&
              item.network
          )
          .map((item: any) => ({
            id: String(item.id),
            currency: String(item.currency || "").toUpperCase(),
            network: String(item.network || ""),
            min: Number(item.min) || 0,
            max: Number(item.max) || 0,
            decimals: Number(item.decimals) || 6,
            usdRate:
              Number(item.usdRate) ||
              CRYPTO_USD_RATES[String(item.currency).toUpperCase()] ||
              1,
            eta: String(item.eta || ""),
            isActive: item.isActive,
            withdrawEnabled: item.withdrawEnabled,
          }));

        const map = new Map(FALLBACK_CRYPTOS.map((c) => [c.id, c]));
        remoteCryptos.forEach((rc) => map.set(rc.id, rc));
        setCryptoOptions(Array.from(map.values()));
      })
      .catch(() => setCryptoOptions(FALLBACK_CRYPTOS));

    fetch("/api/bank-accounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const accounts = (d?.bankAccounts || []) as SavedBank[];
        setBankAccounts(accounts);
        const def = accounts.find((a) => a.isDefault) || accounts[0];
        if (def) setSelectedBankId(def.id);
      })
      .catch(() => {});

    fetch("/api/portal/metrics", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const avail = Number(
          d?.availableBalance ?? d?.metrics?.availableBalance ?? 0
        );
        setBalance(Number.isFinite(avail) ? avail : 0);
        if (typeof d?.kycStatus === "string") setKycStatus(d.kycStatus);
      })
      .catch(() => {
        setBalance(0);
      });

    fetch("/api/portal/data", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const name = d?.investor?.name;
        if (typeof name === "string" && name.trim()) {
          setInvestorName(name.trim());
          setHolder((prev) => prev || name.trim());
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (method === "bank" && selectedBank && !holder) {
      setHolder(selectedBank.accountHolder || investorName);
    }
  }, [method, selectedBank, holder, investorName]);

  async function copy(text: string, tag: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(tag);
      setTimeout(() => setCopied(""), 1500);
    } catch {}
  }

  function prepareSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (kycStatus === "pending" || kycStatus === "rejected") {
      setError(
        isAr
          ? "يجب توثيق الهوية قبل السحب"
          : "Identity verification is required before withdrawal"
      );
      return;
    }

    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError(isAr ? "أدخل مبلغًا صحيحًا" : "Enter a valid amount");
      return;
    }
    if (!holder.trim()) {
      setError(isAr ? "أدخل اسم المستفيد" : "Enter the beneficiary name");
      return;
    }

    let destinationId = "",
      destinationName = "",
      currencyCode = "",
      wallet = "",
      network = "",
      eta = "",
      iban = "";
    let amountSAR = 0,
      displayAmount = "";

    if (method === "bank") {
      if (!selectedBank) {
        setError(isAr ? "اختر حسابًا بنكيًا" : "Select a bank account");
        return;
      }
      currencyCode = detectCurrency(selectedBank.iban) || "";
      if (!currencyCode) {
        setError(
          isAr
            ? "IBAN غير مدعوم للسحب"
            : "IBAN is not supported for withdrawal"
        );
        return;
      }
      iban = selectedBank.iban;
      destinationId = selectedBank.id;
      destinationName = selectedBank.bankName;
      amountSAR = toSAR(amountNum, currencyCode, rates);
      displayAmount = fmt(amountNum) + " " + currencyCode;
      eta = isAr ? "1-3 أيام عمل" : "1-3 business days";
    } else {
      if (!selectedCrypto) {
        setError(isAr ? "اختر المحفظة الرقمية" : "Select the crypto wallet");
        return;
      }
      const addr = walletAddress.trim();
      if (!addr) {
        setError(
          isAr ? "أدخل عنوان المحفظة" : "Enter the wallet address"
        );
        return;
      }
      if (
        selectedCrypto.network === "ERC20" &&
        !/^0x[a-fA-F0-9]{40}$/.test(addr)
      ) {
        setError(isAr ? "عنوان ERC20 غير صالح" : "Invalid ERC20 address");
        return;
      }
      if (
        selectedCrypto.network === "BEP20" &&
        !/^0x[a-fA-F0-9]{40}$/.test(addr)
      ) {
        setError(isAr ? "عنوان BEP20 غير صالح" : "Invalid BEP20 address");
        return;
      }
      if (
        selectedCrypto.network === "TRC20" &&
        !/^T[a-zA-Z0-9]{33}$/.test(addr)
      ) {
        setError(isAr ? "عنوان TRC20 غير صالح" : "Invalid TRC20 address");
        return;
      }
      if (
        selectedCrypto.network === "Bitcoin" &&
        !/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(addr)
      ) {
        setError(
          isAr ? "عنوان Bitcoin غير صالح" : "Invalid Bitcoin address"
        );
        return;
      }
      if (
        amountNum < selectedCrypto.min ||
        amountNum > selectedCrypto.max
      ) {
        setError(
          isAr
            ? `المبلغ خارج النطاق (${selectedCrypto.min} - ${selectedCrypto.max} ${selectedCrypto.currency})`
            : `Amount out of range (${selectedCrypto.min} - ${selectedCrypto.max} ${selectedCrypto.currency})`
        );
        return;
      }
      currencyCode = selectedCrypto.currency;
      wallet = addr;
      network = selectedCrypto.network;
      destinationId = selectedCrypto.id;
      destinationName =
        selectedCrypto.currency + " (" + selectedCrypto.network + ")";
      amountSAR =
        (amountNum * selectedCrypto.usdRate) / SAR_TO_USD;
      displayAmount =
        fmt(amountNum, selectedCrypto.decimals) +
        " " +
        selectedCrypto.currency;
      eta =
        selectedCrypto.eta ||
        (isAr ? "مراجعة يدوية" : "Manual review");
    }

    if (!Number.isFinite(amountSAR) || amountSAR <= 0) {
      setError(
        isAr ? "تعذر حساب قيمة السحب" : "Unable to calculate withdrawal value"
      );
      return;
    }
    if (balance !== null && amountSAR > balance) {
      setError(
        isAr
          ? `المبلغ يتجاوز الرصيد المتاح (${fmt(balance)} SAR)`
          : `Amount exceeds available balance (${fmt(balance)} SAR)`
      );
      return;
    }

    const requestReference =
      "WDR-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    setPending({
      method,
      destinationId,
      originalAmount: amountNum,
      displayAmount,
      amountSAR,
      currency: currencyCode,
      destinationName,
      walletAddress: wallet || undefined,
      network: network || undefined,
      accountHolder: holder.trim(),
      iban: iban || undefined,
      requestReference,
      note: note.trim(),
      eta,
    });
  }

  async function executeSubmit() {
    if (!pending || loading) return;
    setLoading(true);
    setError("");
    const details: Record<string, any> =
      pending.method === "bank"
        ? {
            destinationId: pending.destinationId,
            requestReference: pending.requestReference,
            originalAmount: pending.originalAmount,
            destinationName: pending.destinationName,
            accountHolder: pending.accountHolder,
            currency: pending.currency,
            iban: pending.iban,
            amount: pending.displayAmount,
            note: pending.note,
            transferReference: txRef.trim(),
          }
        : {
            destinationId: pending.destinationId,
            requestReference: pending.requestReference,
            originalAmount: pending.originalAmount,
            destinationName: pending.destinationName,
            accountHolder: pending.accountHolder,
            walletAddress: pending.walletAddress,
            network: pending.network,
            currency: pending.currency,
            amount: pending.displayAmount,
            note: pending.note,
            transferReference: txRef.trim(),
          };
    const payload = {
      type: "withdraw",
      amount: 0,
      note: pending.note,
      details,
    };
    let lastError = "",
      lastStatus = 0;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        });
        const text = await res.text();
        let data: any = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch {}
        if (res.ok) {
          router.push("/portal/requests");
          return;
        }
        lastStatus = res.status;
        lastError =
          data.error || (isAr ? "فشل الإرسال" : "Failed to send");
        const retryable =
          res.status === 503 ||
          (res.status === 409 && /تزامن|conflict/i.test(lastError));
        if (!retryable || attempt === 2) break;
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      } catch (netErr: any) {
        lastError =
          netErr?.message ||
          (isAr ? "تعذر الاتصال بالخادم" : "Unable to connect to the server");
        if (attempt === 2) break;
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
    setError(
      lastError ||
        (isAr ? `فشل الإرسال (${lastStatus})` : `Failed to send (${lastStatus})`)
    );
    setLoading(false);
  }

  const needsKyc = kycStatus === "pending" || kycStatus === "rejected";
  const amountNum = Number(amount);
  const previewSAR =
    destCurrency && Number.isFinite(amountNum) && amountNum > 0
      ? toSAR(amountNum, destCurrency, rates)
      : 0;

  const cryptoSelectOptions: IconOption[] = cryptoOptions.map((c) => ({
    value: c.id,
    label: `${c.currency} — ${c.network}`,
    icon: <BrandIcon brand={getBrand(c.currency)} size="sm" />,
  }));

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="mx-auto max-w-2xl p-4 sm:p-6"
    >
      <Link
        href="/portal/dashboard"
        className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-ink"
      >
        <ChevronLeft className={cn("h-4 w-4", isAr && "rotate-180")} />{" "}
        {isAr ? "رجوع للوحة التحكم" : "Back to dashboard"}
      </Link>

      <div className="card mt-4 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink">
              {isAr ? "سحب" : "Withdrawal"}
            </h1>
            <p className="text-sm text-ink-tertiary">
              {isAr
                ? "اسحب مبلغًا من محفظتك الاستثمارية"
                : "Withdraw an amount from your investment portfolio"}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-brand-500/20 bg-gradient-to-br from-brand-500/10 via-surface-muted to-surface-muted p-4 sm:p-5">
          <p className="text-xs font-semibold text-ink-tertiary">
            {isAr ? "الرصيد المتاح للسحب" : "Available balance for withdrawal"}
          </p>
          <p
            dir="ltr"
            className={cn(
              "mt-2 break-words text-[40px] font-black leading-none tracking-tight tabular-nums text-ink sm:text-[48px]",
              isAr ? "text-right" : "text-left"
            )}
          >
            {balance === null ? "..." : money(balance)}
          </p>
        </div>

        {needsKyc && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">
                {isAr ? "حسابك غير موثق" : "Your account is not verified"}
              </p>
              <p className="mt-1 text-xs">
                {isAr
                  ? "يجب رفع وثائق الهوية لتفعيل السحب."
                  : "You must upload identity documents to enable withdrawals."}
              </p>
              <Link
                href="/portal/profile?section=accountVerification"
                className="mt-2 inline-block rounded-lg bg-warning/20 px-3 py-1.5 text-xs font-bold text-warning hover:bg-warning/30"
              >
                {isAr ? "رفع الهوية" : "Upload ID"}
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={prepareSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold text-ink-secondary">
              {isAr ? "طريقة الاستلام" : "Receiving method"}
            </label>
            <div className="flex rounded-xl border border-line bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => setMethod("bank")}
                className={
                  "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-bold transition " +
                  (method === "bank"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-tertiary hover:text-ink-secondary")
                }
              >
                <Building2 className="h-4 w-4" />{" "}
                {isAr ? "حساب بنكي" : "Bank account"}
              </button>
              <button
                type="button"
                onClick={() => setMethod("crypto")}
                className={
                  "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-bold transition " +
                  (method === "crypto"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-tertiary hover:text-ink-secondary")
                }
              >
                <Coins className="h-4 w-4" />{" "}
                {isAr ? "محفظة رقمية" : "Crypto wallet"}
              </button>
            </div>
          </div>

          {method === "bank" &&
            (bankAccounts.length === 0 ? (
              <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
                <p className="font-bold">
                  {isAr
                    ? "لا توجد حسابات بنكية محفوظة"
                    : "No saved bank accounts"}
                </p>
                <p className="mt-1 text-xs">
                  {isAr
                    ? "أضف حسابًا بنكيًا أولًا من صفحة الإعدادات."
                    : "Add a bank account first from the settings page."}
                </p>
                <Link
                  href="/portal/profile?section=bank&add=1"
                  className="mt-2 inline-block rounded-lg bg-warning/20 px-3 py-1.5 text-xs font-bold text-warning hover:bg-warning/30"
                >
                  {isAr ? "إضافة حساب" : "Add account"}
                </Link>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-2 block text-xs font-semibold text-ink-secondary">
                    {isAr ? "الحساب البنكي" : "Bank account"}
                  </label>
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="w-full rounded-xl border border-line bg-surface-muted px-3 py-3 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName} — {b.iban.slice(0, 4)}...
                        {b.iban.slice(-4)}
                        {b.isDefault
                          ? isAr
                            ? " (افتراضي)"
                            : " (default)"
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>
                {selectedBank && (
                  <div className="rounded-xl border border-brand-500/30 bg-brand-500/10 p-4 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                          {isAr ? "صاحب الحساب" : "Account holder"}
                        </p>
                        <p className="mt-1 truncate font-bold text-ink">
                          {selectedBank.accountHolder}
                        </p>
                      </div>
                      <div className="shrink-0 rounded-lg bg-surface px-2 py-1 text-xs font-bold text-brand-600 dark:text-brand-400">
                        {destCurrency || "—"}
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                        IBAN
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <code
                          className="flex-1 break-all font-mono text-xs text-ink"
                          dir="ltr"
                        >
                          {selectedBank.iban}
                        </code>
                        <button
                          type="button"
                          onClick={() => copy(selectedBank.iban, "iban")}
                          className="rounded bg-brand-600 p-1.5 text-on-brand"
                        >
                          {copied === "iban" ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ))}

          {method === "crypto" && (
            <>
              <div>
                <label className="mb-2 block text-xs font-semibold text-ink-secondary">
                  {isAr ? "العملة والشبكة" : "Currency and network"}
                </label>
                <IconSelect
                  value={selectedCryptoId}
                  onChange={(v) => {
                    setSelectedCryptoId(v);
                    setError("");
                  }}
                  placeholder={
                    isAr
                      ? "— اختر العملة والشبكة —"
                      : "— Select currency and network —"
                  }
                  options={cryptoSelectOptions}
                  accent="amber"
                />
              </div>

              {selectedCrypto && (
                <div>
                  <label className="mb-2 block text-xs font-semibold text-ink-secondary">
                    {isAr
                      ? "عنوان محفظتك (المستلمة)"
                      : "Your wallet address (receiving)"}
                  </label>
                  <input
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                    placeholder="0x... / T... / bc1..."
                    className="w-full rounded-xl border border-warning/30 bg-warning/10 px-3 py-3 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-warning focus:outline-none"
                    dir="ltr"
                  />
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-warning">
                    <AlertTriangle className="h-3 w-3" />{" "}
                    {isAr
                      ? `أرسل على شبكة ${selectedCrypto.network} فقط`
                      : `Send on ${selectedCrypto.network} network only`}
                  </p>
                </div>
              )}
            </>
          )}

          <div>
            <label className="mb-2 block text-xs font-semibold text-ink-secondary">
              {isAr ? "اسم المستفيد" : "Beneficiary name"}
            </label>
            <input
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              placeholder={isAr ? "الاسم الكامل" : "Full name"}
              className="w-full rounded-xl border border-line bg-surface-muted px-3 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ink-tertiary">
              {isAr
                ? "يمكن تعديله عن الاسم المحفوظ — يُسجَّل الأصلي للمراجعة."
                : "Can be edited from the saved name — the original is recorded for review."}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-ink-secondary">
              {isAr ? "المبلغ" : "Amount"}{" "}
              {destCurrency ? "(" + destCurrency + ")" : ""}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl border border-line bg-surface-muted px-3 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
            />
            {previewSAR > 0 && (
              <p className="mt-1 text-xs font-medium text-ink-secondary">
                ≈ {fmt(previewSAR)} {sarLabel}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-ink-secondary">
              {isAr ? "الرقم المرجعي (اختياري)" : "Reference number (optional)"}
            </label>
            <input
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
              placeholder="Transaction ID / Reference"
              className="w-full rounded-xl border border-line bg-surface-muted px-3 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
              dir="ltr"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-ink-secondary">
              {isAr ? "ملاحظة (اختياري)" : "Note (optional)"}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-info/30 bg-info/10 p-3 text-xs text-info">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              {isAr
                ? "سيتم مراجعة الطلب قبل التنفيذ. سيظهر في سجل الطلبات فور الإرسال."
                : "The request will be reviewed before execution. It will appear in requests history immediately after submission."}
            </span>
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              needsKyc ||
              (method === "bank" && (!selectedBank || !destCurrency)) ||
              (method === "crypto" && !selectedCrypto)
            }
            className="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-on-brand hover:bg-brand-700 disabled:opacity-50"
          >
            {loading
              ? isAr
                ? "جارٍ الإرسال..."
                : "Sending..."
              : isAr
                ? "تأكيد طلب السحب"
                : "Confirm withdrawal request"}
          </button>
        </form>
      </div>

      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-ink">
              {isAr ? "تأكيد الطلب" : "Confirm request"}
            </h2>
            <div className="mt-4 space-y-3 rounded-xl bg-surface-muted p-4 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-ink-secondary">
                  {isAr ? "المبلغ:" : "Amount:"}
                </span>
                <strong
                  dir="ltr"
                  className="text-xl font-black tabular-nums text-ink"
                >
                  {pending.displayAmount}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">
                  {isAr ? "المستفيد:" : "Beneficiary:"}
                </span>
                <strong className="text-ink">{pending.accountHolder}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">
                  {isAr ? "الوجهة:" : "Destination:"}
                </span>
                <strong className="text-ink">
                  {pending.destinationName}
                </strong>
              </div>
              {pending.iban && (
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0 text-ink-secondary">IBAN:</span>
                  <strong
                    className="break-all text-start font-mono text-[11px] text-ink"
                    dir="ltr"
                  >
                    {pending.iban}
                  </strong>
                </div>
              )}
              {pending.walletAddress && (
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0 text-ink-secondary">
                    {isAr ? "المحفظة:" : "Wallet:"}
                  </span>
                  <strong
                    className="break-all text-start font-mono text-[11px] text-ink"
                    dir="ltr"
                  >
                    {pending.walletAddress}
                  </strong>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-2 border-t border-line pt-2">
                <span className="text-ink-secondary">
                  {isAr ? "المعادل بالريال:" : "Equivalent in SAR:"}
                </span>
                <strong
                  dir="ltr"
                  className="text-base font-black tabular-nums text-brand-600 dark:text-brand-400"
                >
                  {fmt(pending.amountSAR)} {sarLabel}
                </strong>
              </div>
            </div>
            {error && (
              <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </p>
            )}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                disabled={loading}
                className="flex-1 rounded-xl border border-line-strong bg-surface py-2.5 text-sm font-bold text-ink-secondary disabled:opacity-50 hover:bg-surface-muted"
              >
                {isAr ? "رجوع" : "Back"}
              </button>
              <button
                type="button"
                onClick={executeSubmit}
                disabled={loading}
                className="flex-1 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-on-brand hover:bg-brand-700 disabled:opacity-50"
              >
                {loading
                  ? isAr
                    ? "جارٍ الإرسال..."
                    : "Sending..."
                  : isAr
                    ? "تأكيد نهائي"
                    : "Final confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
