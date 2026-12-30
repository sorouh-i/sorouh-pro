"use client";
import { useMemo, useState, useEffect } from "react";
import {
  TrendingUp, Download, Loader2, Printer, ArrowRight, Info,
  Percent, CalendarDays, Coins, AlertTriangle,
  BarChart3, BookOpen, ShieldCheck, ChevronDown, ChevronUp,
  FileText, AlertCircle, Receipt, Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveData } from "@/lib/use-live-data";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import { CURRENCIES } from "@/lib/currency";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { cn } from "@/lib/utils";

type Period = "day" | "week" | "month" | "quarter" | "half" | "year";
type Basis = "month" | "year";
type Mode = "simple" | "compound";

const PERIODS: { key: Period; labelAr: string; labelEn: string; days: number }[] = [
  { key: "day", labelAr: "يوم", labelEn: "Day", days: 1 },
  { key: "week", labelAr: "أسبوع", labelEn: "Week", days: 7 },
  { key: "month", labelAr: "شهر", labelEn: "Month", days: 30 },
  { key: "quarter", labelAr: "ربع سنة", labelEn: "Quarter", days: 90 },
  { key: "half", labelAr: "نصف سنة", labelEn: "Half year", days: 180 },
  { key: "year", labelAr: "سنة", labelEn: "Year", days: 365 },
];

const BASES: { key: Basis; labelAr: string; labelEn: string; adverbAr: string; adverbEn: string; days: number }[] = [
  { key: "month", labelAr: "شهري", labelEn: "Monthly", adverbAr: "شهرياً", adverbEn: "monthly", days: 30 },
  { key: "year", labelAr: "سنوي", labelEn: "Annual", adverbAr: "سنوياً", adverbEn: "annually", days: 365 },
];

const SCENARIO_META = [
  { key: "downside", labelAr: "سيناريو سلبي", labelEn: "Downside scenario", colorVar: "--danger", defaultRate: -20 },
  { key: "conservative", labelAr: "متحفظ", labelEn: "Conservative", colorVar: "--muted", defaultRate: 5 },
  { key: "moderate", labelAr: "متوسط", labelEn: "Moderate", colorVar: "--brand-500", defaultRate: 8 },
  { key: "optimistic", labelAr: "متفائل", labelEn: "Optimistic", colorVar: "--warning", defaultRate: 12 },
] as const;

const varRgb = (name: string) => `rgb(var(${name}))`;
const varRgba = (name: string, alpha: number) => `rgb(var(${name}) / ${alpha})`;

const MAX_ANNUAL_PCT = 100;
const WARN_ANNUAL_PCT = 30;

const MARKET_BENCHMARKS = [
  { nameAr: "سندات حكومية", nameEn: "Government bonds", low: 3, high: 5 },
  { nameAr: "صناديق الدخل", nameEn: "Income funds", low: 4, high: 8 },
  { nameAr: "عقارات", nameEn: "Real estate", low: 8, high: 12 },
  { nameAr: "أسهم (S&P 500 تاريخياً)", nameEn: "Equities (S&P 500 historically)", low: 8, high: 12 },
  { nameAr: "صناديق الملكية الخاصة", nameEn: "Private equity funds", low: 15, high: 25 },
  { nameAr: "صناديق المغامرة", nameEn: "Venture capital funds", low: 20, high: 35 },
];

const ASSET_UNIVERSE_AR = [
  "النسب المرجعية (5%/8%/12% افتراضياً) مستمدة من متوسطات تاريخية واسعة لفئات أصول مختلفة، وليست مستمدة من محفظة المستثمر الفعلية.",
  "الأداة لا تفضّل ورقة مالية معينة، لكنها تستخدم أسعاراً مرجعية عامة بناءً على فئات الأصول أعلاه.",
  "استثمارات أخرى لم تُؤخذ في الاعتبار في هذه الأداة قد تكون لها خصائص مماثلة أو أفضل.",
  "الأداة لا تتضمن قائمة أوراق مالية معينة، ولا تنفذ أي عملية شراء أو بيع.",
];

const ASSET_UNIVERSE_EN = [
  "Reference rates (5%/8%/12% by default) are derived from broad historical averages of different asset classes, not from the investor's actual portfolio.",
  "The tool does not favor a specific security; it uses general reference rates based on the asset classes above.",
  "Other investments not considered in this tool may have similar or better characteristics.",
  "The tool does not include a specific list of securities, and does not execute any buy or sell operation.",
];

const LIMITATIONS_AR = [
  "لا تشمل الأداة الزكاة أو الضرائب — القيم المعروضة إجمالية بهذا الخصوص.",
  "لا تأخذ الأداة في الاعتبار السيولة أو القيود على السحب في الصناديق.",
  "تفترض الأداة إعادة استثمار الأرباح دون احتكاك (لا رسوم معاملات).",
  "تفترض الأداة معدل عائد ثابتاً — لا تقلبات سوقية داخل الفترة.",
  "لا تأخذ الأداة في الاعتبار الرسوم القانونية أو رسوم الاكتتاب.",
  "رسوم الأداء تُحتسب مرة واحدة في نهاية الفترة — معظم الصناديق تحتسبها دورياً، لذا صافي القيمة الفعلي قد يكون أقل.",
  "شهر = 30 يوماً، سنة = 365 يوماً (تقريب).",
  "النتائج تقديرية، وتعتمد كلياً على الفرضيات التي يُدخلها المستخدم.",
];

const LIMITATIONS_EN = [
  "The tool does not include Zakat or taxes — values shown are gross in this regard.",
  "The tool does not take into account liquidity or withdrawal restrictions in funds.",
  "The tool assumes profit reinvestment without friction (no transaction fees).",
  "The tool assumes a fixed return rate — no market fluctuations within the period.",
  "The tool does not consider legal fees or subscription fees.",
  "Performance fees are calculated once at the end of the period — most funds calculate them periodically, so the actual net value may be lower.",
  "Month = 30 days, year = 365 days (approximation).",
  "Results are estimates and depend entirely on the assumptions entered by the user.",
];

function mgmtFeeInBasis(annualFeePct: number, basisDays: number): number {
  return annualFeePct * (basisDays / 365);
}

function calcGrossValue(
  pv: number,
  ratePct: number,
  days: number,
  basisDays: number,
  mode: Mode
): number {
  if (pv <= 0) return pv;
  const r = ratePct / 100;
  const factor = days / basisDays;

  if (mode === "simple") {
    const raw = pv * (1 + r * factor);
    return Math.max(0, raw);
  }

  if (1 + r <= 0) return 0;
  return pv * Math.pow(1 + r, factor);
}

function calcNetValue(
  pv: number,
  grossRatePct: number,
  annualMgmtFeePct: number,
  perfFeePct: number,
  days: number,
  basisDays: number,
  mode: Mode
): {
  netValue: number;
  grossNoFees: number;
  grossWithMgmt: number;
  totalGain: number;
  mgmtFeeImpact: number;
  perfFeeAmount: number;
} {
  const feeBasis = mgmtFeeInBasis(annualMgmtFeePct, basisDays);
  const netRate = grossRatePct - feeBasis;

  const grossNoFees = calcGrossValue(pv, grossRatePct, days, basisDays, mode);
  const grossWithMgmt = calcGrossValue(pv, netRate, days, basisDays, mode);

  const mgmtFeeImpact = grossNoFees - grossWithMgmt;
  const gainAfterMgmt = grossWithMgmt - pv;
  const perfFeeAmount =
    gainAfterMgmt > 0 ? gainAfterMgmt * (perfFeePct / 100) : 0;

  const netValue = Math.max(0, grossWithMgmt - perfFeeAmount);
  const totalGain = netValue - pv;

  return { netValue, grossNoFees, grossWithMgmt, totalGain, mgmtFeeImpact, perfFeeAmount };
}

function annualizedEquivalent(
  ratePct: number,
  basisDays: number,
  mode: Mode
): number {
  const r = ratePct / 100;
  const factor = 365 / basisDays;

  if (mode === "simple") {
    const annualized = r * factor * 100;
    return Math.max(-100, annualized);
  }

  if (1 + r <= 0) return -100;
  return (Math.pow(1 + r, factor) - 1) * 100;
}

function calcRealValue(
  nominal: number,
  inflationPct: number,
  days: number
): number {
  const years = days / 365;
  const denom = Math.pow(1 + inflationPct / 100, years);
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

function calcNetSeries(
  pv: number,
  grossRatePct: number,
  annualMgmtFeePct: number,
  perfFeePct: number,
  days: number,
  basisDays: number,
  mode: Mode,
  points: number
): number[] {
  const arr: number[] = [];
  for (let i = 0; i <= points; i++) {
    const d = (days / points) * i;
    arr.push(
      calcNetValue(pv, grossRatePct, annualMgmtFeePct, perfFeePct, d, basisDays, mode).netValue
    );
  }
  return arr;
}

export default function CalculatorPage() {
  const { currency, convert } = useCurrency();
  const { data, loading, lastSync } = useLiveData<any>("/api/portal/data", 15000);
  const { format: formatCurrency } = useCurrency();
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

  const t = {
    title: isAr ? "حاسبة العائد المستقبلي" : "Future return calculator",
    subtitle: isAr
      ? "محاكاة تقديرية — تعرض نطاقاً من النتائج المحتملة، بما في ذلك الخسارة، بعد الرسوم."
      : "Estimate simulation — shows a range of potential outcomes, including loss, after fees.",
    csv: "CSV",
    print: isAr ? "طباعة" : "Print",
    info: isAr
      ? "أداة عرض نطاق نتائج احتمالية. النتائج تعتمد على الفرضيات التي تُدخلها، وتشمل رسوم الإدارة والأداء. الأداء الفعلي قد يختلف جوهرياً."
      : "A tool to show a range of possible outcomes. Results depend on the assumptions you enter, and include management and performance fees. Actual performance may differ materially.",
    amountLabel: isAr ? "المبلغ" : "Amount",
    balanceLabel: isAr ? "الرصيد" : "Balance",
    actualRoi: isAr ? "العائد الفعلي" : "Actual return",
    returnType: isAr ? "نوع العائد" : "Return type",
    simple: isAr ? "بسيط" : "Simple",
    compound: isAr ? "مركّب" : "Compound",
    rateBasis: isAr ? "أساس النسبة" : "Rate basis",
    basisNote: isAr
      ? "النسب المدخلة مقيّمة على أساس"
      : "Entered rates are based on",
    basisNote2: isAr
      ? "لا نقبل أساساً يومياً/أسبوعياً لأنها نسب غير واقعية للاستثمار."
      : "Daily/weekly basis is not accepted because it is unrealistic for investment.",
    period: isAr ? "الفترة" : "Period",
    ratesLabel: isAr ? "النسب (%) — تشمل سيناريو سلبي" : "Rates (%) — includes a downside scenario",
    presets: {
      conservative: isAr ? "تحفظي" : "Conservative",
      moderate: isAr ? "متوسط" : "Moderate",
      optimistic: isAr ? "متفائل" : "Optimistic",
    },
    annually: isAr ? "سنوياً" : "annually",
    ratesHelp: isAr
      ? "الافتراضي: -20% / 5% / 8% / 12%. نسب فوق 30% سنوياً تُحذّر، فوق 100% تُحجب."
      : "Default: -20% / 5% / 8% / 12%. Rates above 30% annually warn; above 100% are blocked.",
    feesLabel: isAr
      ? "الرسوم — تُخصم من العائد (Net Performance)"
      : "Fees — deducted from return (Net Performance)",
    mgmtFee: isAr ? "رسوم الإدارة السنوية" : "Annual management fee",
    perfFee: isAr ? "رسوم الأداء (من الأرباح)" : "Performance fee (of profits)",
    mgmtFeeNote: isAr
      ? `تُحوَّل إلى أساس ${isAr ? BASES.find((b) => b.key === basis)?.labelAr : BASES.find((b) => b.key === basis)?.labelEn} قبل الخصم`
      : "Converted to the selected basis before deduction",
    perfFeeNote: isAr ? "مرة واحدة في نهاية الفترة" : "Once at the end of the period",
    inflation: isAr ? "تعديل التضخم (اختياري)" : "Inflation adjustment (optional)",
    inflationHelp: isAr
      ? "معدل تضخم سنوي (يمكن أن يكون سالباً للانكماش). القيم الحقيقية تُحسب بقسمة القيمة الاسمية على (1 + تضخم)^سنوات."
      : "Annual inflation rate (can be negative for deflation). Real values are computed by dividing nominal value by (1 + inflation)^years.",
    warn: isAr
      ? `إحدى النسب تزيد على ${WARN_ANNUAL_PCT}% سنوياً — نسبة مرتفعة تاريخياً.`
      : `One of the rates exceeds ${WARN_ANNUAL_PCT}% annually — historically high.`,
    methodology: isAr ? "المنهجية والافتراضات والقيود" : "Methodology, assumptions, and limitations",
    formulas: isAr ? "المعادلات:" : "Formulas:",
    limitations: isAr ? "القيود:" : "Limitations:",
    universe: isAr ? "كون الاستثمارات (Universe of Investments)" : "Universe of Investments",
    disclosure: isAr ? "إفصاح التفضيل:" : "Preference disclosure:",
    disclosureText: isAr
      ? "الأداة لا تُفضّل ورقة مالية معينة، لكنها تستخدم أسعاراً مرجعية عامة بناءً على فئات الأصول أعلاه. استثمارات أخرى لم تُؤخذ في الاعتبار قد تكون لها خصائص مماثلة أو أفضل."
      : "The tool does not favor a specific security; it uses general reference rates based on the asset classes above. Other investments not considered may have similar or better characteristics.",
    rangeNoticeTitle: isAr
      ? "الأداة تعرض فقط نطاقاً من النتائج المحتملة — لا تنبؤاً."
      : "The tool shows only a range of possible results — not a prediction.",
    rangeNoticeBody: (min: string, max: string) =>
      isAr
        ? `نطاق النتائج بعد ${periodLabel} (بعد الرسوم): من ${min} إلى ${max}. النتائج قد تختلف في كل استخدام ومع مرور الوقت.`
        : `Result range after ${periodLabel} (after fees): from ${min} to ${max}. Results may vary with each use and over time.`,
    scenarioNetReturn: isAr ? "العائد الصافي:" : "Net return:",
    scenarioGrowth: isAr ? "النمو:" : "Growth:",
    scenarioFeeImpact: isAr ? "أثر الرسوم:" : "Fee impact:",
    scenarioFeeBreakdown: (mgmt: string, perf: string) =>
      isAr ? `(إدارة: ${mgmt} · أداء: ${perf})` : `(Mgmt: ${mgmt} · Perf: ${perf})`,
    scenarioAnnualized: isAr ? "معدل إجمالي معادل:" : "Equivalent annualized rate:",
    realLabel: isAr ? "حقيقية:" : "Real:",
    chartTitle: (p: string) =>
      isAr
        ? `نطاق النتائج الصافية بعد الرسوم — عبر ${p}`
        : `Net result range after fees — over ${p}`,
    chartNow: isAr ? "الآن" : "Now",
    chartDays: isAr ? "ي" : "d",
    chartLossNote: isAr
      ? "المنطقة الحمراء تمثل احتمالية الخسارة (القيم تحت خط الأساس)."
      : "The red area represents loss probability (values below baseline).",
    comparisonTitle: isAr
      ? "مقارنة الفترات — صافي القيمة بعد الرسوم"
      : "Period comparison — net value after fees",
    periodCol: isAr ? "الفترة" : "Period",
    selected: isAr ? "محددة" : "Selected",
    enterAmount: isAr
      ? "أدخل مبلغاً أكبر من صفر لعرض النتائج."
      : "Enter an amount greater than zero to display results.",
    footer: isAr
      ? "الحسابات مبنية على فرضياتك، وليست توصية استثمارية."
      : "Calculations are based on your assumptions, not investment advice.",
    back: isAr ? "العودة للوحة" : "Back to dashboard",
    cannotShow: isAr ? "لا يمكن عرض البيانات" : "Unable to display data",
    unauthorized: isAr ? "حسابك غير مصرّح له بالوصول." : "Your account is not authorized to access.",
  };

  const [amount, setAmount] = useState<number>(0);
  const [period, setPeriod] = useState<Period>("year");
  const [basis, setBasis] = useState<Basis>("year");
  const [mode, setMode] = useState<Mode>("compound");
  const [rates, setRates] = useState<[number, number, number, number]>([-20, 5, 8, 12]);
  const [mgmtFee, setMgmtFee] = useState<number>(1.5);
  const [perfFee, setPerfFee] = useState<number>(20);
  const [inflationOn, setInflationOn] = useState<boolean>(false);
  const [inflation, setInflation] = useState<number>(2.5);
  const [showMethodology, setShowMethodology] = useState<boolean>(false);
  const [showUniverse, setShowUniverse] = useState<boolean>(false);

  useEffect(() => {
    if (data?.investor?.balance && amount === 0) {
      setAmount(Math.round(data.investor.balance));
    }
  }, [data, amount]);

  const periodDays = PERIODS.find((p) => p.key === period)!.days;
  const periodLabel = isAr
    ? PERIODS.find((p) => p.key === period)!.labelAr
    : PERIODS.find((p) => p.key === period)!.labelEn;
  const basisObj = BASES.find((b) => b.key === basis)!;
  const basisLabel = isAr ? basisObj.labelAr : basisObj.labelEn;
  const basisAdverb = isAr ? basisObj.adverbAr : basisObj.adverbEn;

  const annualizedRates = useMemo(() => {
    return rates.map((r) => annualizedEquivalent(r, basisObj.days, mode));
  }, [rates, basisObj.days, mode]);

  const blocked = annualizedRates.some((a) => a > MAX_ANNUAL_PCT || a < -100);
  const warned = !blocked && annualizedRates.some((a) => a > WARN_ANNUAL_PCT);

  const summary = useMemo(() => {
    if (blocked) return [];
    return SCENARIO_META.map((meta, i) => {
      const rate = rates[i] || 0;
      const calc = calcNetValue(amount, rate, mgmtFee, perfFee, periodDays, basisObj.days, mode);
      const realValue = inflationOn ? calcRealValue(calc.netValue, inflation, periodDays) : null;
      const gainPct = amount > 0 ? (calc.totalGain / amount) * 100 : 0;
      return {
        ...meta,
        label: isAr ? meta.labelAr : meta.labelEn,
        rate,
        ...calc,
        realValue,
        gainPct,
        annualized: annualizedRates[i],
      };
    });
  }, [amount, periodDays, basisObj.days, mode, rates, mgmtFee, perfFee, inflationOn, inflation, blocked, annualizedRates, isAr]);

  const rangeSummary = useMemo(() => {
    if (summary.length === 0) return null;
    const values = summary.map((s) => s.netValue);
    return { min: Math.min(...values), max: Math.max(...values) };
  }, [summary]);

  const chartPoints = Math.max(2, Math.min(periodDays, 30));
  const series = useMemo(() => {
    if (blocked) return [];
    return SCENARIO_META.map((meta, i) => ({
      ...meta,
      label: isAr ? meta.labelAr : meta.labelEn,
      series: calcNetSeries(amount, rates[i] || 0, mgmtFee, perfFee, periodDays, basisObj.days, mode, chartPoints),
    }));
  }, [amount, periodDays, basisObj.days, mode, rates, mgmtFee, perfFee, chartPoints, blocked, isAr]);

  const currentROI = useMemo(() => {
    const inv = data?.investor || {};
    const cap = inv.capital || 0;
    const profit = inv.totalProfits || 0;
    return cap > 0 ? (profit / cap) * 100 : 0;
  }, [data]);

  function updateRate(i: number, val: number) {
    setRates((prev) => {
      const next = [...prev] as [number, number, number, number];
      next[i] = Math.max(-100, Math.min(200, Number.isFinite(val) ? val : 0));
      return next;
    });
  }

  function applyPreset(preset: "conservative" | "moderate" | "optimistic") {
    if (preset === "conservative") setRates([-10, 3, 5, 8]);
    if (preset === "moderate") setRates([-20, 5, 8, 12]);
    if (preset === "optimistic") setRates([-25, 8, 12, 20]);
  }

  function exportCSV() {
    if (amount <= 0 || blocked) return;
    const headers: string[] = isAr
      ? [
          "الفترة",
          "السيناريو",
          `النسبة (${basisAdverb})`,
          "صافي القيمة (SAR)",
          "صافي العائد (SAR)",
          "أثر رسوم الإدارة (SAR)",
          "رسوم الأداء (SAR)",
        ]
      : [
          "Period",
          "Scenario",
          `Rate (${basisAdverb})`,
          "Net value (SAR)",
          "Net return (SAR)",
          "Management fee impact (SAR)",
          "Performance fee (SAR)",
        ];
    if (inflationOn) headers.push(isAr ? "القيمة الحقيقية (SAR)" : "Real value (SAR)");

    const rows: (string | number)[][] = [];
    PERIODS.forEach((p) => {
      SCENARIO_META.forEach((meta, i) => {
        const calc = calcNetValue(amount, rates[i], mgmtFee, perfFee, p.days, basisObj.days, mode);
        const row: (string | number)[] = [
          isAr ? p.labelAr : p.labelEn,
          isAr ? meta.labelAr : meta.labelEn,
          rates[i],
          Math.round(calc.netValue),
          Math.round(calc.totalGain),
          Math.round(calc.mgmtFeeImpact),
          Math.round(calc.perfFeeAmount),
        ];
        if (inflationOn) row.push(Math.round(calcRealValue(calc.netValue, inflation, p.days)));
        rows.push(row);
      });
    });

    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `calculator-${basis}-${period}-${mode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading || !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-ink-tertiary" />
      </div>
    );
  }
  if (data.error) {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        lang={language}
        className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-center"
      >
        <p className="font-semibold text-danger">{t.cannotShow}</p>
        <p className="mt-2 text-sm text-ink-secondary">{data.reason || t.unauthorized}</p>
      </div>
    );
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{t.title}</h1>
          <p className="mt-1 text-sm text-ink-secondary">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LiveSyncIndicator lastSync={lastSync} />
          <button
            onClick={exportCSV}
            disabled={blocked || amount <= 0}
            className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-muted disabled:opacity-40"
          >
            <Download className="h-4 w-4" /> {t.csv}
          </button>
          <a
            href={`/portal/calculator/print?amount=${amount}&period=${period}&basis=${basis}&mode=${mode}&r1=${rates[0]}&r2=${rates[1]}&r3=${rates[2]}&r4=${rates[3]}&mf=${mgmtFee}&pf=${perfFee}&infOn=${inflationOn ? 1 : 0}&inf=${inflation}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" disabled={blocked || amount <= 0}>
              <Printer className="h-4 w-4" /> {t.print}
            </Button>
          </a>
        </div>
      </div>

      {/* Info */}
      <div className="flex items-start gap-2 rounded-2xl border border-info/30 bg-info/10 px-4 py-3 text-xs text-info">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t.info}</span>
      </div>

      {/* Inputs */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-5">
        {/* Amount + mode */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 flex items-center gap-1 text-sm font-medium text-ink-secondary">
              <Coins className="h-4 w-4" /> {t.amountLabel} ({currency || "SAR"})
            </label>
            <input
              type="number"
              value={amount || ""}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm tabular-nums text-ink focus:border-brand-500 focus:outline-none"
              min="0"
              step="1000"
              placeholder="1000"
              aria-label={t.amountLabel}
            />
            <p className="mt-1 text-xs text-ink-tertiary">
              {t.balanceLabel}: {money(data.investor?.balance || 0)} · {t.actualRoi}:{" "}
              <span className={cn("font-semibold", currentROI >= 0 ? "text-brand-500" : "text-danger")}>
                {currentROI >= 0 ? "+" : ""}{currentROI.toFixed(2)}%
              </span>
            </p>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1 text-sm font-medium text-ink-secondary">
              <Percent className="h-4 w-4" /> {t.returnType}
            </label>
            <div className="flex gap-2">
              {([
                { key: "simple", label: t.simple },
                { key: "compound", label: t.compound },
              ] as const).map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMode(m.key)}
                  className={cn(
                    "flex-1 rounded-lg px-4 py-2 text-sm font-medium transition",
                    mode === m.key
                      ? "bg-brand-600 text-on-brand shadow-sm"
                      : "border border-line bg-surface text-ink-secondary hover:bg-surface-muted"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Basis */}
        <div>
          <label className="mb-2 flex items-center gap-1 text-sm font-medium text-ink-secondary">
            <Percent className="h-4 w-4" /> {t.rateBasis}
          </label>
          <div className="grid grid-cols-2 gap-2 max-w-md">
            {BASES.map((b) => (
              <button
                key={b.key}
                onClick={() => setBasis(b.key)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition",
                  basis === b.key
                    ? "bg-info text-on-brand shadow-sm"
                    : "border border-line bg-surface text-ink-secondary hover:bg-surface-muted"
                )}
              >
                {isAr ? b.labelAr : b.labelEn}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-tertiary">
            {t.basisNote} <strong>{basisLabel}</strong>. {t.basisNote2}
          </p>
        </div>

        {/* Period */}
        <div>
          <label className="mb-2 flex items-center gap-1 text-sm font-medium text-ink-secondary">
            <CalendarDays className="h-4 w-4" /> {t.period}
          </label>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition",
                  period === p.key
                    ? "bg-brand-600 text-on-brand shadow-sm"
                    : "border border-line bg-surface text-ink-secondary hover:bg-surface-muted"
                )}
              >
                {isAr ? p.labelAr : p.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Rates */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="flex items-center gap-1 text-sm font-medium text-ink-secondary">
              <Percent className="h-4 w-4" /> {t.ratesLabel}
            </label>
            <div className="flex gap-1">
              {([
                { key: "conservative" as const, label: t.presets.conservative },
                { key: "moderate" as const, label: t.presets.moderate },
                { key: "optimistic" as const, label: t.presets.optimistic },
              ]).map((preset) => (
                <button
                  key={preset.key}
                  onClick={() => applyPreset(preset.key)}
                  className="rounded border border-line px-2 py-0.5 text-[10px] text-ink-tertiary hover:bg-surface-muted"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {SCENARIO_META.map((meta, i) => {
              const annual = annualizedRates[i];
              const isBlock = annual > MAX_ANNUAL_PCT || annual < -100;
              const isWarn = !isBlock && annual > WARN_ANNUAL_PCT;
              return (
                <div key={meta.key}>
                  <div className="mb-1 flex items-center gap-1 text-xs text-ink-secondary">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: varRgb(meta.colorVar) }} />
                    {isAr ? meta.labelAr : meta.labelEn}
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      value={rates[i]}
                      onChange={(e) => updateRate(i, Number(e.target.value))}
                      min="-100"
                      max="200"
                      step="0.5"
                      aria-label={`${isAr ? meta.labelAr : meta.labelEn} %`}
                      className={cn(
                        "w-full rounded-lg border bg-surface px-3 py-2 ps-7 text-sm tabular-nums text-ink focus:outline-none",
                        isBlock
                          ? "border-danger focus:border-danger"
                          : isWarn
                          ? "border-warning focus:border-warning"
                          : "border-line focus:border-brand-500"
                      )}
                    />
                    <span className="absolute start-2 top-1/2 -translate-y-1/2 text-xs text-ink-muted">%</span>
                  </div>
                  <p
                    className={cn(
                      "mt-1 text-[10px] tabular-nums",
                      isBlock
                        ? "text-danger font-semibold"
                        : isWarn
                        ? "text-warning"
                        : "text-ink-tertiary"
                    )}
                  >
                    ≈ {annual.toLocaleString("en-US", { maximumFractionDigits: 1 })}% {t.annually}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-ink-tertiary">{t.ratesHelp}</p>
        </div>

        {/* Fees */}
        <div>
          <label className="mb-2 flex items-center gap-1 text-sm font-medium text-ink-secondary">
            <Receipt className="h-4 w-4" /> {t.feesLabel}
          </label>
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <div>
              <div className="mb-1 text-xs text-ink-secondary">{t.mgmtFee}</div>
              <div className="relative">
                <input
                  type="number"
                  value={mgmtFee}
                  onChange={(e) => setMgmtFee(Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
                  min="0"
                  max="10"
                  step="0.1"
                  aria-label={t.mgmtFee}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 ps-7 text-sm tabular-nums text-ink focus:border-brand-500 focus:outline-none"
                />
                <span className="absolute start-2 top-1/2 -translate-y-1/2 text-xs text-ink-muted">%</span>
              </div>
              <p className="mt-1 text-[10px] text-ink-tertiary">{t.mgmtFeeNote}</p>
            </div>
            <div>
              <div className="mb-1 text-xs text-ink-secondary">{t.perfFee}</div>
              <div className="relative">
                <input
                  type="number"
                  value={perfFee}
                  onChange={(e) => setPerfFee(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                  min="0"
                  max="50"
                  step="1"
                  aria-label={t.perfFee}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 ps-7 text-sm tabular-nums text-ink focus:border-brand-500 focus:outline-none"
                />
                <span className="absolute start-2 top-1/2 -translate-y-1/2 text-xs text-ink-muted">%</span>
              </div>
              <p className="mt-1 text-[10px] text-ink-tertiary">{t.perfFeeNote}</p>
            </div>
          </div>
        </div>

        {/* Inflation */}
        <div>
          <label className="flex items-center justify-between text-sm font-medium text-ink-secondary">
            <span className="flex items-center gap-1">
              <Wind className="h-4 w-4" /> {t.inflation}
            </span>
            <button
              onClick={() => setInflationOn(!inflationOn)}
              className={cn(
                "relative h-6 w-11 rounded-full transition",
                inflationOn ? "bg-brand-600" : "bg-toggle-off"
              )}
              aria-label={t.inflation}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-5 w-5 rounded-full bg-toggle-knob transition",
                  inflationOn ? "start-0.5" : "start-5"
                )}
              />
            </button>
          </label>
          {inflationOn && (
            <div className="mt-2 flex items-center gap-3">
              <div className="relative max-w-[160px]">
                <input
                  type="number"
                  value={inflation}
                  onChange={(e) =>
                    setInflation(Math.max(-10, Math.min(20, Number(e.target.value) || 0)))
                  }
                  min="-10"
                  max="20"
                  step="0.1"
                  aria-label={t.inflation}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 ps-7 text-sm tabular-nums text-ink focus:border-brand-500 focus:outline-none"
                />
                <span className="absolute start-2 top-1/2 -translate-y-1/2 text-xs text-ink-muted">%</span>
              </div>
              <p className="text-xs text-ink-tertiary">{t.inflationHelp}</p>
            </div>
          )}
        </div>
      </div>

      {/* Warn */}
      {!blocked && warned && (
        <div className="flex items-start gap-2 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.warn}</span>
        </div>
      )}

      {/* Methodology */}
      <div className="rounded-2xl border border-line bg-surface shadow-sm">
        <button
          onClick={() => setShowMethodology(!showMethodology)}
          className="flex w-full items-center justify-between px-5 py-4 text-start"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            <FileText className="h-4 w-4 text-info" />
            {t.methodology}
          </span>
          {showMethodology ? <ChevronUp className="h-4 w-4 text-ink-tertiary" /> : <ChevronDown className="h-4 w-4 text-ink-tertiary" />}
        </button>
        {showMethodology && (
          <div className="border-t border-line px-5 py-4 space-y-3 text-sm text-ink-secondary">
            <div>
              <p className="font-semibold text-ink">{t.formulas}</p>
              <ul className="mt-1 list-disc ps-5 space-y-1 text-xs">
                {isAr ? (
                  <>
                    <li><strong>بسيط:</strong> القيمة = المبلغ × (1 + النسبة × (أيام الفترة ÷ أيام الأساس))، بحد أدنى صفر.</li>
                    <li><strong>مركّب:</strong> القيمة = المبلغ × (1 + النسبة)^(أيام الفترة ÷ أيام الأساس)</li>
                    <li><strong>رسوم الإدارة:</strong> تُحوَّل من سنوية إلى أساس الفترة قبل الخصم: الرسوم × (أيام الأساس ÷ 365)</li>
                    <li><strong>صافي المعدل:</strong> النسبة − رسوم الإدارة (محوّلة)</li>
                    <li><strong>رسوم الأداء:</strong> تُحتسب على الربح الصافي بعد رسوم الإدارة، {perfFee}%، مرة واحدة في النهاية.</li>
                    <li><strong>أثر رسوم الإدارة:</strong> الفرق الفعلي بين القيمة بلا رسوم والقيمة بعد رسوم الإدارة.</li>
                    <li><strong>التضخم:</strong> القيمة الحقيقية = الاسمية ÷ (1 + تضخم)^(سنوات)</li>
                  </>
                ) : (
                  <>
                    <li><strong>Simple:</strong> Value = Amount × (1 + Rate × (Period days ÷ Basis days)), minimum zero.</li>
                    <li><strong>Compound:</strong> Value = Amount × (1 + Rate)^(Period days ÷ Basis days)</li>
                    <li><strong>Management fee:</strong> converted from annual to basis before deduction: Fee × (Basis days ÷ 365)</li>
                    <li><strong>Net rate:</strong> Rate − Management fee (converted)</li>
                    <li><strong>Performance fee:</strong> calculated on net profit after management fee, {perfFee}%, once at the end.</li>
                    <li><strong>Management fee impact:</strong> the actual difference between value with no fees and value after management fees.</li>
                    <li><strong>Inflation:</strong> Real value = Nominal ÷ (1 + inflation)^(years)</li>
                  </>
                )}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-ink">{t.limitations}</p>
              <ul className="mt-1 list-disc ps-5 space-y-1 text-xs">
                {(isAr ? LIMITATIONS_AR : LIMITATIONS_EN).map((l, i) => (<li key={i}>{l}</li>))}
              </ul>
            </div>
            <p className="rounded-lg bg-info/10 p-3 text-xs">
              <strong>{isAr ? "الأداة تعرض فقط نطاقاً من النتائج المحتملة" : "The tool shows only a range of possible results"}</strong>{" "}
              — {isAr ? "لا تُقدّم تنبؤاً بنتيجة محددة. النتائج قد تختلف في كل استخدام ومع مرور الوقت." : "it does not predict a specific result. Results may vary with each use and over time."}
            </p>
          </div>
        )}
      </div>

      {/* Universe */}
      <div className="rounded-2xl border border-line bg-surface shadow-sm">
        <button
          onClick={() => setShowUniverse(!showUniverse)}
          className="flex w-full items-center justify-between px-5 py-4 text-start"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            <BookOpen className="h-4 w-4 text-info" />
            {t.universe}
          </span>
          {showUniverse ? <ChevronUp className="h-4 w-4 text-ink-tertiary" /> : <ChevronDown className="h-4 w-4 text-ink-tertiary" />}
        </button>
        {showUniverse && (
          <div className="border-t border-line px-5 py-4 space-y-3 text-sm text-ink-secondary">
            <ul className="list-disc ps-5 space-y-2 text-xs">
              {(isAr ? ASSET_UNIVERSE_AR : ASSET_UNIVERSE_EN).map((u, i) => (<li key={i}>{u}</li>))}
            </ul>
            <div className="rounded-lg bg-warning/10 p-3 text-xs">
              <strong>{t.disclosure}</strong> {t.disclosureText}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              {MARKET_BENCHMARKS.map((b) => (
                <div
                  key={b.nameEn}
                  className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-xs"
                >
                  <span className="text-ink-secondary">{isAr ? b.nameAr : b.nameEn}</span>
                  <span className="font-semibold tabular-nums text-ink">
                    {b.low}–{b.high}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {!blocked && amount > 0 && summary.length > 0 && rangeSummary && (
        <>
          {/* Range notice */}
          <div className="rounded-2xl border border-line bg-surface-muted/50 p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-tertiary" />
              <div className="text-xs text-ink-secondary">
                <p className="font-semibold text-ink">{t.rangeNoticeTitle}</p>
                <p className="mt-1">
                  {t.rangeNoticeBody(
                    money(Math.round(rangeSummary.min)),
                    money(Math.round(rangeSummary.max))
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Scenario cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {summary.map((s) => (
              <div
                key={s.key}
                className="rounded-2xl border border-line bg-surface p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-ink-secondary">{s.label}</p>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{ backgroundColor: varRgba(s.colorVar, 0.2), color: varRgb(s.colorVar) }}
                  >
                    {s.rate}% {basisAdverb}
                  </span>
                </div>
                <p className="mt-2 text-xl font-bold tabular-nums" style={{ color: varRgb(s.colorVar) }}>
                  {formatAbbrev(convert(s.netValue))} {CURRENCIES[currency].symbol}
                </p>
                {s.realValue !== null && (
                  <p className="text-[10px] text-ink-tertiary mt-0.5">
                    {t.realLabel} {formatAbbrev(convert(s.realValue))} {CURRENCIES[currency].symbol}
                  </p>
                )}
                <div className="mt-2 space-y-0.5 text-[10px] text-ink-tertiary">
                  <p>
                    {t.scenarioNetReturn}{" "}
                    <span className="font-semibold" style={{ color: varRgb(s.colorVar) }}>
                      {s.totalGain >= 0 ? "+" : ""}
                      {formatAbbrev(convert(s.totalGain))} {CURRENCIES[currency].symbol}
                    </span>
                  </p>
                  <p>
                    {t.scenarioGrowth}{" "}
                    <span className="font-semibold text-ink">
                      {s.gainPct >= 0 ? "+" : ""}
                      {s.gainPct.toFixed(2)}%
                    </span>
                  </p>
                  <p>
                    {t.scenarioFeeImpact}{" "}
                    <span className="font-mono text-ink">
                      {formatAbbrev(convert(s.mgmtFeeImpact + s.perfFeeAmount))} {CURRENCIES[currency].symbol}
                    </span>
                  </p>
                  <p className="text-[9px] text-ink-muted">
                    {t.scenarioFeeBreakdown(formatAbbrev(s.mgmtFeeImpact), formatAbbrev(s.perfFeeAmount))}
                  </p>
                </div>
                <p className="mt-2 border-t border-line pt-1.5 text-[10px] text-ink-muted">
                  {t.scenarioAnnualized} {s.annualized.toLocaleString("en-US", { maximumFractionDigits: 1 })}% {t.annually}
                </p>
              </div>
            ))}
          </div>

          {/* Chart */}
          {series.length > 0 && (
            <div className="rounded-2xl border border-line bg-surface shadow-sm">
              <div className="border-b border-line px-5 py-4">
                <h2 className="font-semibold text-ink flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-brand-500" />
                  {t.chartTitle(periodLabel)}
                </h2>
              </div>
              <div className="p-5">
                <svg viewBox="0 0 800 280" className="w-full h-56" preserveAspectRatio="none">
                  {(() => {
                    const allVals = series.flatMap((s) => s.series);
                    const maxV = Math.max(...allVals, amount);
                    const minV = Math.min(...allVals, amount, 0);
                    const range = Math.max(maxV - minV, Math.max(maxV * 0.001, 1));
                    const W = 800, H = 280;
                    const padX = 55, padY = 30;
                    const innerW = W - padX * 2;
                    const innerH = H - padY * 2;
                    const yFor = (v: number) => padY + innerH * (1 - (v - minV) / range);
                    const baselineY = yFor(amount);

                    const downsideSeries = series.find((s) => s.key === "downside")?.series || [];
                    const hasLoss = downsideSeries.some((v) => v < amount - 0.5);
                    let lossAreaPath = "";
                    if (hasLoss && downsideSeries.length > 0) {
                      const pts = downsideSeries.map((v, i) => ({
                        x: padX + (i / chartPoints) * innerW,
                        y: yFor(v),
                      }));
                      lossAreaPath = `M ${pts[0].x} ${baselineY} `;
                      pts.forEach((p) => { lossAreaPath += `L ${p.x} ${p.y} `; });
                      lossAreaPath += `L ${pts[pts.length - 1].x} ${baselineY} Z`;
                    }

                    return (
                      <>
                        {hasLoss && lossAreaPath && (
                          <path d={lossAreaPath} fill="rgb(var(--danger))" fillOpacity="0.12" />
                        )}
                        <line
                          x1={padX}
                          x2={W - padX}
                          y1={baselineY}
                          y2={baselineY}
                          stroke="rgb(var(--muted))"
                          strokeDasharray="4 4"
                          strokeWidth="1"
                        />
                        <text
                          x={padX - 4}
                          y={baselineY + 3}
                          textAnchor="end"
                          fontSize="9"
                          fill="rgb(var(--muted))"
                        >
                          {formatAbbrev(amount)}
                        </text>
                        {[0, 0.25, 0.5, 0.75, 1].map((t2, i) => {
                          const x = padX + t2 * innerW;
                          return (
                            <text
                              key={i}
                              x={x}
                              y={H - padY + 16}
                              textAnchor="middle"
                              fontSize="10"
                              fill="rgb(var(--muted))"
                            >
                              {t2 === 0 ? t.chartNow : `${Math.round(periodDays * t2)} ${t.chartDays}`}
                            </text>
                          );
                        })}
                        {series.map((s) => {
                          const pts = s.series
                            .map((v, i) => {
                              const x = padX + (i / chartPoints) * innerW;
                              return `${x},${yFor(v)}`;
                            })
                            .join(" ");
                          return (
                            <polyline
                              key={s.key}
                              points={pts}
                              fill="none"
                              stroke={varRgb(s.colorVar)}
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          );
                        })}
                        {series.map((s, i) => (
                          <g key={`legend-${s.key}`}>
                            <rect x={padX + i * 140} y={padY - 20} width="12" height="12" fill={varRgb(s.colorVar)} rx="2" />
                            <text x={padX + i * 140 + 18} y={padY - 10} fontSize="10" fill="rgb(var(--text))">
                              {s.label} ({rates[i]}%)
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
                <p className="mt-2 text-[10px] text-ink-tertiary">{t.chartLossNote}</p>
              </div>
            </div>
          )}

          {/* Comparison table */}
          <div className="rounded-2xl border border-line bg-surface shadow-sm">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-semibold text-ink flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-brand-500" />
                {t.comparisonTitle}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="table-standard">
                <thead>
                  <tr>
                    <th>{t.periodCol}</th>
                    {SCENARIO_META.map((m, i) => (
                      <th key={m.key} style={{ color: varRgb(m.colorVar) }}>
                        {isAr ? m.labelAr : m.labelEn} ({rates[i]}%)
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIODS.map((p) => (
                    <tr
                      key={p.key}
                      className={cn(
                        p.key === period && "bg-brand-500/10"
                      )}
                    >
                      <td className="font-medium text-ink">
                        {isAr ? p.labelAr : p.labelEn}
                        {p.key === period && (
                          <span className="ms-2 rounded-full bg-brand-500/20 px-1.5 py-0.5 text-[10px] font-bold text-brand-500">
                            {t.selected}
                          </span>
                        )}
                      </td>
                      {rates.map((r, i) => {
                        const calc = calcNetValue(amount, r, mgmtFee, perfFee, p.days, basisObj.days, mode);
                        return (
                          <td key={i} className="tabular-nums">
                            <div className="font-semibold text-ink">
                              {formatAbbrev(calc.netValue)}
                            </div>
                            <div
                              className={cn(
                                "text-[10px]",
                                calc.totalGain >= 0 ? "text-brand-500" : "text-danger"
                              )}
                            >
                              {calc.totalGain >= 0 ? "+" : ""}
                              {formatAbbrev(calc.totalGain)}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!blocked && amount === 0 && (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center">
          <p className="text-sm text-ink-tertiary">{t.enterAmount}</p>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-xs text-ink-tertiary">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-500" />
          {t.footer}
        </div>
        <a
          href="/portal/dashboard"
          className="flex items-center gap-1 text-sm text-ink-tertiary hover:text-ink"
        >
          {t.back}
          <ArrowRight className={cn("h-4 w-4", isAr && "rotate-180")} />
        </a>
      </div>
    </div>
  );
}
