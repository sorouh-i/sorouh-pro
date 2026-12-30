"use client";
import { useEffect, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import { Button } from "@/components/ui/button";

type Period = "day" | "week" | "month" | "quarter" | "half" | "year";
type Basis = "month" | "year";
type Mode = "simple" | "compound";

const PERIODS = [
  { key: "day" as Period, labelAr: "يوم", labelEn: "Day", days: 1 },
  { key: "week" as Period, labelAr: "أسبوع", labelEn: "Week", days: 7 },
  { key: "month" as Period, labelAr: "شهر", labelEn: "Month", days: 30 },
  { key: "quarter" as Period, labelAr: "ربع سنة", labelEn: "Quarter", days: 90 },
  { key: "half" as Period, labelAr: "نصف سنة", labelEn: "Half year", days: 180 },
  { key: "year" as Period, labelAr: "سنة", labelEn: "Year", days: 365 },
];

const BASES = [
  { key: "month" as Basis, labelAr: "شهري", labelEn: "Monthly", adverbAr: "شهرياً", adverbEn: "monthly", days: 30 },
  { key: "year" as Basis, labelAr: "سنوي", labelEn: "Annual", adverbAr: "سنوياً", adverbEn: "annually", days: 365 },
];

const SCENARIO_META = [
  { key: "downside", labelAr: "سيناريو سلبي", labelEn: "Downside scenario" },
  { key: "conservative", labelAr: "متحفظ", labelEn: "Conservative" },
  { key: "moderate", labelAr: "متوسط", labelEn: "Moderate" },
  { key: "optimistic", labelAr: "متفائل", labelEn: "Optimistic" },
] as const;

const MAX_ANNUAL_PCT = 100;

function mgmtFeeInBasis(annualFeePct: number, basisDays: number): number {
  return annualFeePct * (basisDays / 365);
}

function calcGrossValue(pv: number, ratePct: number, days: number, basisDays: number, mode: Mode): number {
  if (pv <= 0) return pv;
  const r = ratePct / 100;
  const factor = days / basisDays;
  if (mode === "simple") {
    return Math.max(0, pv * (1 + r * factor));
  }
  if (1 + r <= 0) return 0;
  return pv * Math.pow(1 + r, factor);
}

function calcNetValue(pv: number, grossRate: number, annualMgmtFee: number, perfFee: number, days: number, basisDays: number, mode: Mode) {
  const feeBasis = mgmtFeeInBasis(annualMgmtFee, basisDays);
  const netRate = grossRate - feeBasis;
  const grossNoFees = calcGrossValue(pv, grossRate, days, basisDays, mode);
  const grossWithMgmt = calcGrossValue(pv, netRate, days, basisDays, mode);
  const mgmtFeeImpact = grossNoFees - grossWithMgmt;
  const gainAfterMgmt = grossWithMgmt - pv;
  const perfFeeAmount = gainAfterMgmt > 0 ? gainAfterMgmt * (perfFee / 100) : 0;
  const netValue = Math.max(0, grossWithMgmt - perfFeeAmount);
  return { netValue, grossNoFees, grossWithMgmt, totalGain: netValue - pv, mgmtFeeImpact, perfFeeAmount };
}

function annualizedEquivalent(ratePct: number, basisDays: number, mode: Mode): number {
  const r = ratePct / 100;
  const factor = 365 / basisDays;
  if (mode === "simple") return Math.max(-100, r * factor * 100);
  if (1 + r <= 0) return -100;
  return (Math.pow(1 + r, factor) - 1) * 100;
}

function calcRealValue(nominal: number, inflationPct: number, days: number): number {
  const denom = Math.pow(1 + inflationPct / 100, days / 365);
  if (denom <= 0) return nominal;
  return nominal / denom;
}

function formatAbbrev(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1e15) return (n / 1e15).toFixed(2) + "Q";
  if (abs >= 1e12) return (n / 1e12).toFixed(2) + "T";
  if (abs >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (abs >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (abs >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(Math.round(n));
}

export default function CalculatorPrintPage() {
  const { data, loading } = useLiveData<any>("/api/portal/data", 15000);
  const { format: formatCurrency } = useCurrency();
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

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

  const [amount, setAmount] = useState(1000);
  const [period, setPeriod] = useState<Period>("month");
  const [basis, setBasis] = useState<Basis>("year");
  const [mode, setMode] = useState<Mode>("compound");
  const [rates, setRates] = useState<[number, number, number, number]>([-20, 5, 8, 12]);
  const [mgmtFee, setMgmtFee] = useState(1.5);
  const [perfFee, setPerfFee] = useState(20);
  const [inflationOn, setInflationOn] = useState(false);
  const [inflation, setInflation] = useState(2.5);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search);
    const get = (k: string, d: number) => {
      const v = p.get(k);
      return v && !Number.isNaN(Number(v)) ? Number(v) : d;
    };
    setAmount(Math.max(0, get("amount", 1000)));
    const per = p.get("period");
    if (per && PERIODS.some((x) => x.key === per)) setPeriod(per as Period);
    const bas = p.get("basis");
    if (bas && BASES.some((x) => x.key === bas)) setBasis(bas as Basis);
    const md = p.get("mode");
    if (md === "simple" || md === "compound") setMode(md);
    setRates([get("r1", -20), get("r2", 5), get("r3", 8), get("r4", 12)]);
    setMgmtFee(Math.max(0, get("mf", 1.5)));
    setPerfFee(Math.max(0, get("pf", 20)));
    setInflationOn(p.get("infOn") === "1");
    setInflation(get("inf", 2.5));
  }, []);

  if (loading || !data) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-ink-muted" /></div>;
  }
  if (data.error) {
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="p-8 text-center text-danger">
        {isAr ? "لا يمكن عرض البيانات." : "Unable to display data."}
      </div>
    );
  }

  const investor = data.investor || {};
  const periodObj = PERIODS.find((p) => p.key === period)!;
  const basisObj = BASES.find((b) => b.key === basis)!;
  const periodLabel = isAr ? periodObj.labelAr : periodObj.labelEn;
  const basisLabel = isAr ? basisObj.labelAr : basisObj.labelEn;
  const modeLabel = mode === "simple" ? (isAr ? "بسيط" : "Simple") : (isAr ? "مركّب" : "Compound");

  const blocked = rates.some((r) => {
    const a = annualizedEquivalent(r, basisObj.days, mode);
    return a > MAX_ANNUAL_PCT || a < -100;
  });

  return (
    <div
      className="force-light mx-auto max-w-4xl bg-surface p-6 print:p-0"
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
    >
      <div className="mb-4 flex justify-end print:hidden">
        <Button onClick={() => window.print()} disabled={blocked}>
          <Printer className="h-4 w-4" />{" "}
          {isAr ? "طباعة / حفظ PDF" : "Print / Save PDF"}
        </Button>
      </div>

      <div className="border-b border-line-strong pb-4">
        <h1 className="text-2xl font-bold text-ink">
          {isAr ? "توقع العائد المستقبلي" : "Projected future return"}
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          {isAr ? "المستثمر:" : "Investor:"}{" "}
          <span className="font-semibold">{investor.name || "—"}</span>
        </p>
        <p className="text-sm text-ink-tertiary">{investor.email || "—"}</p>
        <p className="mt-2 text-xs text-ink-muted">
          {isAr ? "تاريخ الإصدار:" : "Issue date:"}{" "}
          {new Date().toLocaleDateString(locale)} ·{" "}
          {isAr ? "نوع العائد:" : "Return type:"} {modeLabel} ·{" "}
          {isAr ? "أساس النسبة:" : "Rate basis:"} {basisLabel} ·{" "}
          {isAr ? `الرسوم: ${mgmtFee}% إدارة + ${perfFee}% أداء` : `Fees: ${mgmtFee}% management + ${perfFee}% performance`}
        </p>
      </div>

      {blocked ? (
        <div className="mt-8 rounded-lg border-2 border-danger/40 bg-danger/10 p-6 text-center">
          <p className="text-lg font-bold text-danger">
            {isAr ? "النسب غير واقعية" : "Unrealistic rates"}
          </p>
          <p className="mt-2 text-sm text-danger/80">
            {isAr
              ? `إحدى النسب تعادل أكثر من ${MAX_ANNUAL_PCT}% سنوياً أو أقل من -100% — راجع الفرضيات.`
              : `One of the rates equals more than ${MAX_ANNUAL_PCT}% annually or less than -100% — review the assumptions.`}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-4 gap-3">
            <div className="rounded border border-line-strong p-3">
              <p className="text-xs text-ink-tertiary">
                {isAr ? "المبلغ" : "Amount"}
              </p>
              <p className="mt-1 text-base font-bold text-ink">{money(amount)}</p>
            </div>
            <div className="rounded border border-line-strong p-3">
              <p className="text-xs text-ink-tertiary">
                {isAr ? "الفترة" : "Period"}
              </p>
              <p className="mt-1 text-base font-bold text-ink">{periodLabel}</p>
            </div>
            <div className="rounded border border-line-strong p-3">
              <p className="text-xs text-ink-tertiary">
                {isAr ? "نوع العائد" : "Return type"}
              </p>
              <p className="mt-1 text-base font-bold text-ink">{modeLabel}</p>
            </div>
            <div className="rounded border border-line-strong p-3">
              <p className="text-xs text-ink-tertiary">
                {isAr ? "الرصيد الحالي" : "Current balance"}
              </p>
              <p className="mt-1 text-base font-bold text-ink">{money(investor.balance || 0)}</p>
            </div>
          </div>

          <div className="mt-6 rounded border border-line-strong bg-surface-muted p-3 text-xs text-ink-secondary">
            <p className="font-semibold">
              {isAr
                ? "الأداة تعرض فقط نطاقاً من النتائج المحتملة — لا تنبؤاً."
                : "The tool shows only a range of possible results — not a prediction."}
            </p>
            <p className="mt-1">
              {isAr
                ? "النتائج قد تختلف في كل استخدام ومع مرور الوقت."
                : "Results may vary with each use and over time."}
            </p>
          </div>

          <h2 className="mt-6 mb-2 text-lg font-semibold text-ink">
            {isAr ? "صافي القيمة المتوقعة بعد الرسوم" : "Expected net value after fees"}
          </h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-line-strong bg-surface-muted">
                <th className="px-2 py-2 text-start font-semibold text-ink">
                  {isAr ? "الفترة" : "Period"}
                </th>
                {SCENARIO_META.map((m, i) => (
                  <th key={m.key} className="px-2 py-2 text-start font-semibold text-ink">
                    {isAr ? m.labelAr : m.labelEn} ({rates[i]}%)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((p) => (
                <tr
                  key={p.key}
                  className={p.key === period ? "border-b border-line bg-brand-500/10" : "border-b border-line"}
                >
                  <td className="px-2 py-2 font-medium text-ink">
                    {isAr ? p.labelAr : p.labelEn}
                    {p.key === period && (
                      <span className="ms-2 text-xs text-brand-600">
                        {isAr ? "← محددة" : "← Selected"}
                      </span>
                    )}
                  </td>
                  {rates.map((r, i) => {
                    const calc = calcNetValue(amount, r, mgmtFee, perfFee, p.days, basisObj.days, mode);
                    return (
                      <td key={i} className="px-2 py-2 tabular-nums">
                        <div className="font-semibold text-ink">{formatAbbrev(calc.netValue)}</div>
                        <div className={calc.totalGain >= 0 ? "text-[10px] text-brand-600" : "text-[10px] text-danger"}>
                          {calc.totalGain >= 0 ? "+" : ""}{formatAbbrev(calc.totalGain)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {inflationOn && (
            <>
              <h2 className="mt-6 mb-2 text-lg font-semibold text-ink">
                {isAr
                  ? `القيمة الحقيقية بعد تعديل التضخم (${inflation}%)`
                  : `Real value after inflation adjustment (${inflation}%)`}
              </h2>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b-2 border-line-strong bg-surface-muted">
                    <th className="px-2 py-2 text-start font-semibold text-ink">
                      {isAr ? "الفترة" : "Period"}
                    </th>
                    {SCENARIO_META.map((m, i) => (
                      <th key={m.key} className="px-2 py-2 text-start font-semibold text-ink">
                        {isAr ? m.labelAr : m.labelEn} ({rates[i]}%)
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIODS.map((p) => (
                    <tr key={p.key} className={p.key === period ? "border-b border-line bg-brand-500/10" : "border-b border-line"}>
                      <td className="px-2 py-2 font-medium text-ink">
                        {isAr ? p.labelAr : p.labelEn}
                      </td>
                      {rates.map((r, i) => {
                        const calc = calcNetValue(amount, r, mgmtFee, perfFee, p.days, basisObj.days, mode);
                        const real = calcRealValue(calc.netValue, inflation, p.days);
                        return (
                          <td key={i} className="px-2 py-2 tabular-nums text-ink">{formatAbbrev(real)}</td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          <div className="mt-8 space-y-4 text-xs text-ink-secondary leading-relaxed">
            <div className="rounded border border-line-strong p-3">
              <p className="font-semibold text-ink">
                {isAr ? "المنهجية والافتراضات:" : "Methodology and assumptions:"}
              </p>
              <ul className="mt-1 list-disc ps-5 space-y-1">
                {isAr ? (
                  <>
                    <li>بسيط: المبلغ × (1 + النسبة × (أيام الفترة ÷ أيام الأساس))، بحد أدنى صفر.</li>
                    <li>مركّب: المبلغ × (1 + النسبة)^(أيام الفترة ÷ أيام الأساس)</li>
                    <li>رسوم الإدارة: تُحوَّل من سنوية إلى أساس الفترة (× أيام الأساس ÷ 365) قبل الخصم.</li>
                    <li>رسوم الأداء ({perfFee}%): تُحتسب على الربح الصافي بعد رسوم الإدارة، مرة واحدة في نهاية الفترة.</li>
                    <li>التضخم: القيمة الحقيقية = الاسمية ÷ (1 + تضخم)^(سنوات)</li>
                  </>
                ) : (
                  <>
                    <li>Simple: Amount × (1 + Rate × (Period days ÷ Basis days)), minimum zero.</li>
                    <li>Compound: Amount × (1 + Rate)^(Period days ÷ Basis days)</li>
                    <li>Management fee: converted from annual to basis (× Basis days ÷ 365) before deduction.</li>
                    <li>Performance fee ({perfFee}%): calculated on net profit after management fee, once at end of period.</li>
                    <li>Inflation: Real value = Nominal ÷ (1 + inflation)^(years)</li>
                  </>
                )}
              </ul>
            </div>

            <div className="rounded border border-line-strong p-3">
              <p className="font-semibold text-ink">
                {isAr ? "القيود والافتراضات:" : "Limitations and assumptions:"}
              </p>
              <ul className="mt-1 list-disc ps-5 space-y-1">
                {isAr ? (
                  <>
                    <li>لا تشمل الزكاة أو الضرائب.</li>
                    <li>لا تأخذ في الاعتبار السيولة أو القيود على السحب.</li>
                    <li>تفترض إعادة استثمار الأرباح دون احتكاك.</li>
                    <li>تفترض معدل عائد ثابتاً — لا تقلبات سوقية.</li>
                    <li>لا تشمل رسوم الاكتتاب أو الرسوم القانونية.</li>
                    <li>رسوم الأداء تُحتسب مرة واحدة في نهاية الفترة — الصناديق الفعلية تحتسبها دورياً، لذا صافي القيمة الفعلي قد يكون أقل.</li>
                    <li>شهر = 30 يوماً، سنة = 365 يوماً (تقريب).</li>
                  </>
                ) : (
                  <>
                    <li>Does not include Zakat or taxes.</li>
                    <li>Does not take into account liquidity or withdrawal restrictions.</li>
                    <li>Assumes frictionless reinvestment of profits.</li>
                    <li>Assumes a fixed return rate — no market fluctuations.</li>
                    <li>Does not include subscription or legal fees.</li>
                    <li>Performance fees are calculated once at the end of the period — actual funds calculate them periodically, so actual net value may be lower.</li>
                    <li>Month = 30 days, year = 365 days (approximation).</li>
                  </>
                )}
              </ul>
            </div>

            <div className="rounded border border-line-strong p-3">
              <p className="font-semibold text-ink">
                {isAr ? "كون الاستثمارات:" : "Universe of investments:"}
              </p>
              <p className="mt-1">
                {isAr
                  ? "النسب المرجعية مستمدة من متوسطات تاريخية واسعة لفئات أصول مختلفة (سندات، صناديق دخل، عقارات، أسهم، ملكية خاصة، مغامرة) — وليست مستمدة من محفظة المستثمر الفعلية. الأداة لا تفضّل ورقة مالية معينة، لكنها تستخدم أسعاراً مرجعية عامة. استثمارات أخرى لم تُؤخذ في الاعتبار قد تكون لها خصائص مماثلة أو أفضل."
                  : "Reference rates are derived from broad historical averages across different asset classes (bonds, income funds, real estate, equities, private equity, venture) — not from the investor's actual portfolio. The tool does not favor a specific security; it uses general reference rates. Other investments not considered may have similar or better characteristics."}
              </p>
            </div>

            <div className="rounded border border-warning/40 bg-warning/10 p-3">
              <p className="font-semibold text-warning">
                {isAr ? "تنبيه:" : "Warning:"}
              </p>
              <p className="mt-1 text-warning/90">
                {isAr
                  ? "الأداة تعرض فقط نطاقاً من النتائج المحتملة. النتائج قد تختلف في كل استخدام ومع مرور الوقت. الأرقام لا تعكس بالضرورة الأداء الفعلي ولا تُعدّ ضماناً لنتائج مستقبلية."
                  : "The tool shows only a range of possible results. Results may vary with each use and over time. Numbers do not necessarily reflect actual performance and are not a guarantee of future results."}
              </p>
            </div>
          </div>
        </>
      )}

      <div className="mt-8 border-t border-line-strong pt-3 text-center text-xs text-ink-muted">
        {isAr
          ? `صروح الاستثمار | SOROUH — كشف مُولَّد آلياً — ${new Date().toLocaleString(locale)}`
          : `Sorouh Investment | SOROUH — Automatically generated statement — ${new Date().toLocaleString(locale)}`}
      </div>
    </div>
  );
}
