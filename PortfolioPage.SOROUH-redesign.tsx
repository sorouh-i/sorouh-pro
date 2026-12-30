"use client";

import { useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  Download,
  Loader2,
  BarChart3,
  FileText,
  CheckCircle2,
  Copy,
  Check,
  Eye,
  EyeOff,
  Plus,
  ArrowUpFromLine,
  ArrowLeftRight,
  QrCode,
  CreditCard,
  Landmark,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { useCurrency } from "@/lib/currency-context";
import Link from "next/link";

/* ============================================================
   Shared visual components — presentation only
   ============================================================ */

function QuickAction({
  icon,
  label,
  href,
  featured = false,
}: {
  icon: React.ReactNode;
  label: string;
  href?: string;
  featured?: boolean;
}) {
  const content = (
    <>
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-colors ${
          featured
            ? "bg-white/15 text-white"
            : "bg-[#111f36] text-emerald-300 group-hover:bg-emerald-500/15"
        }`}
      >
        {icon}
      </span>
      <span className="text-xs font-bold text-white sm:text-sm">{label}</span>
    </>
  );

  const className = `group flex min-h-[112px] flex-col items-center justify-center gap-3 rounded-[1.35rem] border px-2 py-4 shadow-[0_10px_28px_rgba(0,0,0,0.18)] transition-all duration-200 hover:-translate-y-0.5 ${
    featured
      ? "border-emerald-300/50 bg-gradient-to-br from-[#35c98b] to-[#138b66] shadow-[0_12px_30px_rgba(16,185,129,0.2)] hover:from-[#42d99a] hover:to-[#159b72]"
      : "border-white/10 bg-[#111b30] hover:border-emerald-400/50 hover:bg-[#15243b]"
  }`;

  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" className={className}>
      {content}
    </button>
  );
}

function SectionCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[1.65rem] border border-white/[0.09] bg-[#0e192c] shadow-[0_14px_38px_rgba(0,0,0,0.2)] ${className}`}
    >
      {children}
    </section>
  );
}

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-300">
        {icon}
      </span>
      <div className="min-w-0">
        <h2 className="text-sm font-extrabold text-white sm:text-base">{title}</h2>
        {description && (
          <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">{description}</p>
        )}
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center sm:py-14">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#142139] text-slate-500">
        {icon}
      </div>
      <h3 className="mb-1.5 text-sm font-bold text-white sm:text-base">{title}</h3>
      <p className="max-w-sm text-xs leading-6 text-slate-400 sm:text-sm">{description}</p>
    </div>
  );
}

function Metric({
  label,
  value,
  tone = "default",
  borderStart,
}: {
  label: string;
  value: string;
  tone?: "default" | "positive" | "negative";
  borderStart?: boolean;
}) {
  const color =
    tone === "positive"
      ? "text-emerald-300"
      : tone === "negative"
        ? "text-rose-300"
        : "text-white";

  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-2 px-1 text-center ${
        borderStart ? "border-r border-white/10" : ""
      }`}
    >
      <span className="text-[10px] leading-4 text-slate-400 sm:text-xs">{label}</span>
      <span className={`text-xs font-extrabold tabular-nums sm:text-base ${color}`} dir="ltr">
        {value}
      </span>
    </div>
  );
}

/* ============================================================
   Portfolio page
   Data sources, calculations, actions, state and routes preserved
   ============================================================ */

export default function PortfolioPage() {
  const { data, loading, lastSync } = useLiveData<any>("/api/portal/data", 15000);
  const { format: money } = useCurrency();

  const [showBalance, setShowBalance] = useState(true);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"profits" | "transactions">("profits");

  /* -------- Stats -------- */
  const stats = useMemo(() => {
    if (!data) return { capital: 0, balance: 0, profits: 0, roi: 0 };
    const inv = data.investor || {};
    const profits = data.profits || [];

    const capital = inv.capital || 0;
    const balance = inv.balance || 0;
    const totalProfits =
      inv.totalProfits ||
      profits.reduce((s: number, p: any) => s + (p.amount || 0), 0);
    const roi = capital > 0 ? (totalProfits / capital) * 100 : 0;

    return { capital, balance, profits: totalProfits, roi };
  }, [data]);

  /* -------- Account ID (10 digits, no fake data) -------- */
  const accountId = useMemo(() => {
    const raw =
      data?.investor?.id ??
      data?.investor?.accountId ??
      data?.investor?.memberId ??
      data?.investor?.investorId ??
      data?.investor?.accountNumber;
    if (raw == null) return "";
    const numeric = String(raw).replace(/\D/g, "");
    if (!numeric) return "";
    return numeric.padStart(10, "0").slice(-10);
  }, [data]);

  const cards: any[] = data?.cards || [];
  const accounts: any[] = data?.accounts || [];

  const handleCopy = async () => {
    if (!accountId) return;
    try {
      await navigator.clipboard.writeText(accountId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  /* -------- Loading / error -------- */
  if (loading || !data) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center rounded-[1.5rem] bg-[#080f1e]">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (data.error) {
    return (
      <div className="rounded-2xl border border-rose-400/20 bg-[#251522] p-6 text-center">
        <p className="font-semibold text-rose-200">حسابك معلّق</p>
        <p className="mt-2 text-sm text-rose-300/80">{data.reason}</p>
      </div>
    );
  }

  /* -------- Render -------- */
  return (
    <div
      dir="rtl"
      className="sorouh-portfolio-page mx-auto w-full max-w-6xl space-y-5 rounded-[1.8rem] bg-[#080f1e] px-3 py-4 text-white sm:space-y-6 sm:px-5 sm:py-6 lg:px-7"
    >
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <p className="mb-1 text-[10px] font-bold tracking-[0.18em] text-emerald-300/80">SOROUH INVESTMENT</p>
          <h1 className="text-xl font-black text-white sm:text-2xl">محفظتي</h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">تفاصيل استثماراتك والأرباح المتراكمة.</p>
        </div>
        <div className="rounded-full border border-white/10 bg-[#111c30] px-3 py-2">
          <LiveSyncIndicator lastSync={lastSync} />
        </div>
      </header>

      {/* Main portfolio balance card */}
      <section className="sorouh-portfolio-hero relative isolate overflow-hidden rounded-[1.8rem] border border-emerald-300/25 bg-[radial-gradient(circle_at_12%_85%,rgba(16,185,129,0.2),transparent_35%),linear-gradient(125deg,#0c302f_0%,#0c252c_42%,#101a2d_100%)] p-5 shadow-[0_18px_48px_rgba(0,0,0,0.3)] sm:rounded-[2rem] sm:p-7">
        <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-40 w-40 rounded-full bg-cyan-400/[0.06] blur-3xl" />

        <div className="relative z-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(180px,0.72fr)] md:items-center">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[11px] font-bold text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
                إجمالي قيمة المحفظة
              </span>
              {accountId ? (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/15 px-3 py-2 text-[11px] text-slate-300 transition-colors hover:border-emerald-300/30 hover:text-white"
                  title="نسخ رقم الحساب"
                >
                  <span className="font-mono tracking-wider" dir="ltr">{accountId}</span>
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : (
                <span className="font-mono text-xs text-slate-500" dir="ltr">—</span>
              )}
            </div>

            <div className="mb-5 flex min-w-0 flex-wrap items-center gap-3">
              <span className="min-w-0 break-words text-4xl font-black tracking-tight text-white drop-shadow sm:text-5xl lg:text-6xl" dir="ltr">
                {showBalance ? money(stats.balance) : "••••••"}
              </span>
              <button
                type="button"
                onClick={() => setShowBalance((s) => !s)}
                aria-label={showBalance ? "إخفاء الرصيد" : "إظهار الرصيد"}
                className="rounded-xl border border-white/10 bg-white/[0.06] p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                {showBalance ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
              </button>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-4 py-2 text-sm font-extrabold text-emerald-300">
              <TrendingUp className="h-4 w-4" />
              <span dir="ltr">{stats.roi >= 0 ? "+" : ""}{stats.roi.toFixed(2)}%</span>
              <span className="text-[10px] font-semibold text-emerald-100/70">العائد الاستثماري</span>
            </div>
          </div>

          {/* Decorative growth illustration — visual only */}
          <div className="relative hidden min-h-[150px] items-end justify-center gap-2 md:flex" aria-hidden="true">
            <div className="absolute bottom-10 left-1/2 h-24 w-44 -translate-x-1/2 -rotate-[22deg] rounded-full border-t-[5px] border-emerald-400/80 shadow-[0_-8px_20px_rgba(16,185,129,0.12)]" />
            <TrendingUp className="absolute right-7 top-0 h-14 w-14 -rotate-12 text-emerald-300 drop-shadow-[0_0_12px_rgba(52,211,153,0.5)]" strokeWidth={2.5} />
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="relative z-10 flex flex-col-reverse items-center" style={{ height: `${42 + item * 20}px` }}>
                <div className="h-3 w-12 rounded-[50%] border border-amber-200/60 bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700 shadow-[0_3px_8px_rgba(0,0,0,0.35)]" />
                {Array.from({ length: 2 + item }).map((_, coin) => (
                  <span key={coin} className="-mb-1 h-3 w-12 rounded-[50%] border border-amber-200/60 bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700 shadow-[0_2px_5px_rgba(0,0,0,0.3)]" />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-[#071321]/55 px-2 py-4 backdrop-blur-sm sm:mt-7 sm:px-4">
          <Metric label="رأس المال" value={money(stats.capital)} />
          <Metric
            label="الأرباح المتراكمة"
            value={`${stats.profits >= 0 ? "+" : ""}${money(stats.profits)}`}
            tone="positive"
            borderStart
          />
          <Metric
            label="العائد (ROI)"
            value={`${stats.roi >= 0 ? "+" : ""}${stats.roi.toFixed(2)}%`}
            tone={stats.roi >= 0 ? "positive" : "negative"}
            borderStart
          />
        </div>
      </section>

      {/* Quick actions — original buttons retained without inventing routes */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        <QuickAction icon={<QrCode className="h-6 w-6" />} label="دفع QR" />
        <QuickAction icon={<ArrowLeftRight className="h-6 w-6" />} label="تحويل" />
        <QuickAction icon={<ArrowUpFromLine className="h-6 w-6" />} label="سحب" />
        <QuickAction icon={<Plus className="h-6 w-6" />} label="إيداع" featured />
      </div>

      {/* Portfolio breakdown */}
      <SectionCard className="p-5 sm:p-6">
        <SectionHeading
          icon={<BarChart3 className="h-5 w-5" />}
          title="تفاصيل المحفظة"
          description="توزيع الأصول والسيولة النقدية"
        />
        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-200 sm:text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                المحفظة الرئيسية
              </span>
              <span className="text-xs font-extrabold tabular-nums text-white sm:text-sm">70%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1b2940]">
              <div className="h-full rounded-full bg-gradient-to-l from-emerald-300 to-emerald-600" style={{ width: "70%" }} />
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-200 sm:text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                السيولة النقدية
              </span>
              <span className="text-xs font-extrabold tabular-nums text-white sm:text-sm">30%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1b2940]">
              <div className="h-full rounded-full bg-gradient-to-l from-sky-300 to-blue-600" style={{ width: "30%" }} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <span className="text-xs font-medium text-slate-400 sm:text-sm">تاريخ بدء الاستثمار</span>
            <span className="rounded-xl border border-white/10 bg-[#142139] px-3 py-2 text-xs font-bold tabular-nums text-slate-200 sm:text-sm">
              {data.investor?.joinedAt || "—"}
            </span>
          </div>
        </div>
      </SectionCard>

      {/* Cards & accounts */}
      <SectionCard className="p-5 sm:p-6">
        <SectionHeading
          icon={<CreditCard className="h-5 w-5" />}
          title="البطاقات والحسابات المرتبطة"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c: any, i: number) => (
            <div key={c.id || `card-${i}`} className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-[#142139]/75 px-3.5 py-3">
              <span className="rounded-xl border border-sky-300/10 bg-sky-400/10 p-2.5 text-sky-300">
                <CreditCard className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-200">{c.label || "بطاقة"}</p>
                <p className="mt-1 font-mono text-[11px] text-slate-400" dir="ltr">**** {c.last4 || "****"}</p>
              </div>
            </div>
          ))}

          {accounts.map((a: any, i: number) => (
            <div key={a.id || `acc-${i}`} className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-[#142139]/75 px-3.5 py-3">
              <span className="rounded-xl border border-emerald-300/10 bg-emerald-400/10 p-2.5 text-emerald-300">
                <Landmark className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-200">{a.bank || "حساب بنكي"}</p>
                <p className="mt-1 font-mono text-[11px] text-slate-400" dir="ltr">{a.masked || "****"}</p>
              </div>
            </div>
          ))}

          <button type="button" className="group flex min-h-[66px] items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] px-3.5 py-3 transition-colors hover:border-emerald-300/50 hover:bg-emerald-400/[0.06]">
            <Plus className="h-4 w-4 text-slate-400 transition-colors group-hover:text-emerald-300" />
            <span className="text-xs font-bold text-slate-400 transition-colors group-hover:text-emerald-200">إضافة</span>
          </button>
        </div>

        {cards.length === 0 && accounts.length === 0 && (
          <p className="mt-4 text-center text-xs text-slate-500">لم يتم إضافة أي بطاقات أو حسابات مرتبطة بعد.</p>
        )}
      </SectionCard>

      {/* Profits / transactions tabs */}
      <SectionCard className="overflow-hidden">
        <div className="flex gap-1 border-b border-white/10 px-3 pt-3 sm:px-5">
          <button
            type="button"
            onClick={() => setActiveTab("profits")}
            className={`relative rounded-t-xl px-3 py-3 text-xs font-bold transition-colors sm:px-5 sm:text-sm ${
              activeTab === "profits" ? "bg-emerald-400/10 text-emerald-300" : "text-slate-400 hover:text-white"
            }`}
          >
            سجل الأرباح المتراكمة
            {activeTab === "profits" && <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("transactions")}
            className={`relative rounded-t-xl px-3 py-3 text-xs font-bold transition-colors sm:px-5 sm:text-sm ${
              activeTab === "transactions" ? "bg-emerald-400/10 text-emerald-300" : "text-slate-400 hover:text-white"
            }`}
          >
            سجل المعاملات
            {activeTab === "transactions" && <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-emerald-400" />}
          </button>
        </div>

        {activeTab === "profits" &&
          (!data.profits || data.profits.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-7 w-7" />}
              title="لا توجد أرباح مسجلة"
              description="سيتم إضافة توزيعات الأرباح هنا بمجرد اعتمادها من المدير."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-right text-sm">
                <thead className="bg-[#142139] text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold sm:px-7">التاريخ</th>
                    <th className="px-5 py-4 font-semibold sm:px-7">المبلغ</th>
                    <th className="px-5 py-4 font-semibold sm:px-7">الملاحظة</th>
                    <th className="px-5 py-4 font-semibold sm:px-7">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {data.profits.map((p: any) => (
                    <tr key={p.id} className="transition-colors hover:bg-white/[0.025]">
                      <td className="px-5 py-4 tabular-nums text-slate-300 sm:px-7">{p.date}</td>
                      <td className="px-5 py-4 font-bold tabular-nums text-emerald-300 sm:px-7" dir="ltr">
                        {p.amount >= 0 ? "+" : ""}{money(p.amount)}
                      </td>
                      <td className="px-5 py-4 text-slate-300 sm:px-7">{p.note || "توزيع أرباح"}</td>
                      <td className="px-5 py-4 sm:px-7">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold text-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" /> مدفوع
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {activeTab === "transactions" && (
          <EmptyState
            icon={<TrendingUp className="h-7 w-7" />}
            title="لا توجد معاملات مسجلة"
            description="ستظهر معاملاتك هنا بمجرد إتمامها من قِبل الإدارة."
          />
        )}
      </SectionCard>

      {/* Documents — original destinations preserved */}
      <SectionCard className="p-5 sm:p-6">
        <SectionHeading
          icon={<FileText className="h-5 w-5" />}
          title="المستندات الرسمية"
          description="تحميل كشوف الحساب والعقود الموقعة."
        />
        <div className="space-y-3">
          <Link
            href="/portal/portfolio/print?type=annual"
            target="_blank"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#142139]/75 px-4 py-4 transition-all hover:border-emerald-300/30 hover:bg-[#192b45]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="rounded-xl border border-sky-300/10 bg-sky-400/10 p-2.5 text-sky-300"><FileText className="h-4 w-4" /></span>
              <span className="truncate text-xs font-bold text-slate-200 transition-colors group-hover:text-white sm:text-sm">كشف الحساب السنوي</span>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-slate-400 transition-colors group-hover:text-emerald-300">
              <span className="hidden text-[11px] font-bold sm:inline">تحميل PDF</span>
              <Download className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
            </div>
          </Link>

          <Link
            href="/portal/portfolio/print?type=detailed"
            target="_blank"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#142139]/75 px-4 py-4 transition-all hover:border-emerald-300/30 hover:bg-[#192b45]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="rounded-xl border border-sky-300/10 bg-sky-400/10 p-2.5 text-sky-300"><FileText className="h-4 w-4" /></span>
              <span className="truncate text-xs font-bold text-slate-200 transition-colors group-hover:text-white sm:text-sm">كشف الحساب التفصيلي</span>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-slate-400 transition-colors group-hover:text-emerald-300">
              <span className="hidden text-[11px] font-bold sm:inline">تحميل PDF</span>
              <Download className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
            </div>
          </Link>
        </div>
      </SectionCard>
    </div>
  );
}
