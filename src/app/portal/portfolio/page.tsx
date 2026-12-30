"use client";

import { useMemo, useState } from "react";
import {
  Wallet, TrendingUp, Download, Loader2, BarChart3, FileText,
  CheckCircle2, Eye, EyeOff, Plus, ArrowUpFromLine, ArrowLeftRight,
  CreditCard, Landmark,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { useCurrency } from "@/lib/currency-context";
import { usePreferences } from "@/lib/preferences-context";
import Link from "next/link";
import { cn } from "@/lib/utils";

/* ========== مكونات مشتركة ========== */

function QuickAction({
  icon, label, href, featured = false,
}: { icon: React.ReactNode; label: string; href?: string; featured?: boolean }) {
  const content = (
    <>
      <span className={cn(
        "flex h-11 w-11 items-center justify-center rounded-2xl transition-colors",
        featured ? "bg-on-brand/15 text-on-brand" : "bg-surface-muted text-brand-300 group-hover:bg-brand-500/15"
      )}>
        {icon}
      </span>
      <span className={cn("text-xs font-bold sm:text-sm", featured ? "text-on-brand" : "text-ink")}>
        {label}
      </span>
    </>
  );
  const className = cn(
    "group flex min-h-[112px] flex-col items-center justify-center gap-3 rounded-[1.35rem] border px-2 py-4 transition-all duration-200 hover:-translate-y-0.5",
    featured
      ? "border-brand-300/50 bg-gradient-to-br from-brand-400 to-brand-600 shadow-float hover:from-brand-300 hover:to-brand-500"
      : "border-line bg-surface-raised hover:border-brand-400/50 hover:bg-surface-raised"
  );
  return href ? (
    <Link href={href} className={className}>{content}</Link>
  ) : (
    <button type="button" className={className}>{content}</button>
  );
}

function SectionCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[1.65rem] border border-line/60 bg-surface shadow-xl", className)}>
      {children}
    </section>
  );
}

function SectionHeading({ icon, title, description }: { icon: React.ReactNode; title: string; description?: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-400/15 bg-brand-400/10 text-brand-300">
        {icon}
      </span>
      <div className="min-w-0">
        <h2 className="text-sm font-extrabold text-ink sm:text-base">{title}</h2>
        {description && <p className="mt-1 text-[11px] text-ink-tertiary sm:text-xs">{description}</p>}
      </div>
    </div>
  );
}

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center sm:py-14">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-surface-raised text-ink-muted">
        {icon}
      </div>
      <h3 className="mb-1.5 text-sm font-bold text-ink sm:text-base">{title}</h3>
      <p className="max-w-sm text-xs leading-6 text-ink-tertiary sm:text-sm">{description}</p>
    </div>
  );
}

function Metric({
  label, value, tone = "default", borderStart,
}: { label: string; value: string; tone?: "default" | "positive" | "negative"; borderStart?: boolean }) {
  const color = tone === "positive" ? "text-brand-300" : tone === "negative" ? "text-danger" : "text-ink";
  return (
    <div className={cn(
      "flex min-w-0 flex-col items-center gap-2 px-1 text-center",
      borderStart && "border-s border-line"
    )}>
      <span className="text-[10px] leading-4 text-ink-tertiary sm:text-xs">{label}</span>
      <span className={cn("text-sm font-extrabold leading-tight tabular-nums sm:text-base", color)} dir="ltr">{value}</span>
    </div>
  );
}

/* ========== الصفحة ========== */

export default function PortfolioPage() {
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

  const [showBalance, setShowBalance] = useState(true);
  const [activeTab, setActiveTab] = useState<"profits" | "transactions">("profits");

  const stats = useMemo(() => {
    if (!data) return { capital: 0, balance: 0, profits: 0, roi: 0 };
    const inv = data.investor || {};
    const profits = data.profits || [];
    const capital = inv.capital || 0;
    const balance = inv.balance || 0;
    const totalProfits = inv.totalProfits || profits.reduce((s: number, p: any) => s + (p.amount || 0), 0);
    const roi = capital > 0 ? (totalProfits / capital) * 100 : 0;
    return { capital, balance, profits: totalProfits, roi };
  }, [data]);

  const cards: any[] = data?.cards || [];
  const accounts: any[] = data?.accounts || [];

  if (loading || !data) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center rounded-[1.5rem] bg-surface-base">
        <Loader2 className="h-8 w-8 animate-spin text-brand-400" />
      </div>
    );
  }

  if (data.error) {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        lang={language}
        className="rounded-2xl border border-danger/20 bg-danger/10 p-6 text-center"
      >
        <p className="font-semibold text-danger">
          {isAr ? "حسابك معلّق" : "Your account is suspended"}
        </p>
        <p className="mt-2 text-sm text-danger/80">{data.reason}</p>
      </div>
    );
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="mx-auto w-full max-w-6xl space-y-5 rounded-[1.8rem] bg-surface-base px-3 py-4 text-ink sm:space-y-6 sm:px-5 sm:py-6 lg:px-7"
    >

      {/* ========== بطاقة المحفظة ========== */}
      <section
        className="relative isolate overflow-hidden rounded-[1.8rem] border border-brand-300/25 p-5 shadow-float before:hidden after:hidden sm:rounded-[2rem] sm:p-7"
        style={{
          backgroundImage:
            "radial-gradient(circle at 12% 85%, rgb(var(--brand-500) / 0.2), transparent 35%), linear-gradient(125deg, rgb(var(--wallet-1)) 0%, rgb(var(--wallet-2)) 42%, rgb(var(--wallet-3)) 100%)",
        }}
      >
        <div className="relative z-10">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-300/20 bg-brand-300/10 px-3 py-1.5 text-[11px] font-bold text-brand-200">
              <span className="h-2 w-2 rounded-full bg-brand-400 shadow-[0_0_10px_rgb(var(--brand-400)/0.8)]" />
              {isAr ? "إجمالي قيمة المحفظة" : "Total portfolio value"}
            </span>
          </div>

          <div className="mb-5 flex min-w-0 flex-wrap items-center gap-3">
            <span
              className="min-w-0 break-words text-[40px] font-black leading-none tracking-tight text-on-brand drop-shadow sm:text-[52px] lg:text-[64px]"
              dir="ltr"
            >
              {showBalance ? money(stats.balance) : "••••••"}
            </span>
            <button
              type="button"
              onClick={() => setShowBalance((s) => !s)}
              aria-label={
                showBalance
                  ? isAr
                    ? "إخفاء الرصيد"
                    : "Hide balance"
                  : isAr
                    ? "إظهار الرصيد"
                    : "Show balance"
              }
              className="rounded-xl border border-line/40 bg-surface-muted/40 p-2 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
            >
              {showBalance ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
            </button>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-brand-300/20 bg-brand-300/10 px-4 py-2 text-sm font-extrabold text-brand-300">
            <TrendingUp className="h-4 w-4" />
            <span dir="ltr">
              {showBalance
                ? `${stats.roi >= 0 ? "+" : ""}${stats.roi.toFixed(2)}%`
                : "•••%"}
            </span>
            <span className="text-[10px] font-semibold text-brand-200/70">
              {isAr ? "العائد الاستثماري" : "Return on investment (ROI)"}
            </span>
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-3 gap-1 rounded-2xl border border-line bg-[#0A362B] px-2 py-4 sm:mt-7 sm:px-4">
          <Metric
            label={isAr ? "رأس المال" : "Capital"}
            value={showBalance ? money(stats.capital) : "••••••"}
          />
          <Metric
            label={isAr ? "الأرباح المتراكمة" : "Accumulated profits"}
            value={showBalance ? `${stats.profits >= 0 ? "+" : ""}${money(stats.profits)}` : "••••••"}
            tone="positive"
            borderStart
          />
          <Metric
            label={isAr ? "العائد (ROI)" : "Return on investment (ROI)"}
            value={showBalance ? `${stats.roi >= 0 ? "+" : ""}${stats.roi.toFixed(2)}%` : "•••%"}
            tone={stats.roi >= 0 ? "positive" : "negative"}
            borderStart
          />
        </div>
      </section>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <QuickAction
          icon={<ArrowLeftRight className="h-6 w-6" />}
          href="/portal/requests/new"
          label={isAr ? "تحويل" : "Transfer"}
        />
        <QuickAction
          icon={<ArrowUpFromLine className="h-6 w-6" />}
          href="/portal/withdraw"
          label={isAr ? "سحب" : "Withdrawal"}
        />
        <QuickAction
          icon={<Plus className="h-6 w-6" />}
          href="/portal/deposit"
          label={isAr ? "إيداع" : "Deposit"}
          featured
        />
      </div>

      {/* تفاصيل المحفظة */}
      <SectionCard className="p-5 sm:p-6">
        <SectionHeading
          icon={<BarChart3 className="h-5 w-5" />}
          title={isAr ? "تفاصيل المحفظة" : "Portfolio details"}
          description={
            isAr
              ? "توزيع الأصول والسيولة النقدية"
              : "Asset allocation and cash liquidity"
          }
        />
        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-bold text-ink sm:text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-400" />
                {isAr ? "المحفظة الرئيسية" : "Main portfolio"}
              </span>
              <span className="text-xs font-extrabold tabular-nums text-ink sm:text-sm">70%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-300 to-brand-600 rtl:bg-gradient-to-l"
                style={{ width: "70%" }}
              />
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-bold text-ink sm:text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-info" />
                {isAr ? "السيولة النقدية" : "Cash liquidity"}
              </span>
              <span className="text-xs font-extrabold tabular-nums text-ink sm:text-sm">30%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-info/60 to-info rtl:bg-gradient-to-l"
                style={{ width: "30%" }}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <span className="text-xs font-medium text-ink-tertiary sm:text-sm">
              {isAr ? "تاريخ بدء الاستثمار" : "Investment start date"}
            </span>
            <span className="rounded-xl border border-line bg-surface-raised px-3 py-2 text-xs font-bold tabular-nums text-ink sm:text-sm">
              {data.investor?.joinedAt || "—"}
            </span>
          </div>
        </div>
      </SectionCard>

      {/* البطاقات والحسابات */}
      <SectionCard className="p-5 sm:p-6">
        <SectionHeading
          icon={<CreditCard className="h-5 w-5" />}
          title={
            isAr ? "البطاقات والحسابات المرتبطة" : "Linked cards and accounts"
          }
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c: any, i: number) => (
            <div key={c.id || `card-${i}`} className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface-raised/75 px-3.5 py-3">
              <span className="rounded-xl border border-info/10 bg-info/10 p-2.5 text-info">
                <CreditCard className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-ink">
                  {c.label || (isAr ? "بطاقة" : "Card")}
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-tertiary" dir="ltr">**** {c.last4 || "****"}</p>
              </div>
            </div>
          ))}
          {accounts.map((a: any, i: number) => (
            <div key={a.id || `acc-${i}`} className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface-raised/75 px-3.5 py-3">
              <span className="rounded-xl border border-brand-300/10 bg-brand-400/10 p-2.5 text-brand-300">
                <Landmark className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-ink">
                  {a.bank || (isAr ? "حساب بنكي" : "Bank account")}
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-tertiary" dir="ltr">{a.masked || "****"}</p>
              </div>
            </div>
          ))}

          <Link
            href="/portal/profile?section=bank"
            className="group flex min-h-[66px] items-center justify-center gap-2 rounded-2xl border border-dashed border-line/60 bg-surface-muted/20 px-3.5 py-3 transition-colors hover:border-brand-300/50 hover:bg-brand-400/5"
          >
            <Plus className="h-4 w-4 text-ink-tertiary transition-colors group-hover:text-brand-300" />
            <span className="text-xs font-bold text-ink-tertiary transition-colors group-hover:text-brand-200">
              {isAr ? "إضافة" : "Add"}
            </span>
          </Link>
        </div>
        {cards.length === 0 && accounts.length === 0 && (
          <p className="mt-4 text-center text-xs text-ink-muted">
            {isAr
              ? "لم يتم إضافة أي بطاقات أو حسابات مرتبطة بعد."
              : "No cards or accounts linked yet."}
          </p>
        )}
      </SectionCard>

      {/* التبويبات */}
      <SectionCard className="overflow-hidden">
        <div className="flex gap-1 border-b border-line px-3 pt-3 sm:px-5">
          <button
            type="button"
            onClick={() => setActiveTab("profits")}
            className={cn(
              "relative rounded-t-xl px-3 py-3 text-xs font-bold transition-colors sm:px-5 sm:text-sm",
              activeTab === "profits" ? "bg-brand-400/10 text-brand-300" : "text-ink-tertiary hover:text-ink"
            )}
          >
            {isAr ? "سجل الأرباح المتراكمة" : "Accumulated profit history"}
            {activeTab === "profits" && <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-brand-400" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("transactions")}
            className={cn(
              "relative rounded-t-xl px-3 py-3 text-xs font-bold transition-colors sm:px-5 sm:text-sm",
              activeTab === "transactions" ? "bg-brand-400/10 text-brand-300" : "text-ink-tertiary hover:text-ink"
            )}
          >
            {isAr ? "سجل المعاملات" : "Transaction history"}
            {activeTab === "transactions" && <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-brand-400" />}
          </button>
        </div>

        {activeTab === "profits" &&
          (!data.profits || data.profits.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-7 w-7" />}
              title={isAr ? "لا توجد أرباح مسجلة" : "No profits recorded"}
              description={
                isAr
                  ? "سيتم إضافة توزيعات الأرباح هنا بمجرد اعتمادها من المدير."
                  : "Profit distributions will appear here once approved by the manager."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-start text-sm">
                <thead className="bg-surface-raised text-ink-tertiary">
                  <tr>
                    <th className="px-5 py-4 text-start font-semibold sm:px-7">
                      {isAr ? "التاريخ" : "Date"}
                    </th>
                    <th className="px-5 py-4 text-start font-semibold sm:px-7">
                      {isAr ? "المبلغ" : "Amount"}
                    </th>
                    <th className="px-5 py-4 text-start font-semibold sm:px-7">
                      {isAr ? "الملاحظة" : "Note"}
                    </th>
                    <th className="px-5 py-4 text-start font-semibold sm:px-7">
                      {isAr ? "الحالة" : "Status"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {data.profits.map((p: any) => (
                    <tr key={p.id} className="transition-colors hover:bg-surface-muted/30">
                      <td className="px-5 py-4 tabular-nums text-ink-secondary sm:px-7">{p.date}</td>
                      <td className="px-5 py-4 font-bold tabular-nums text-brand-300 sm:px-7" dir="ltr">
                        {showBalance ? `${p.amount >= 0 ? "+" : ""}${money(p.amount)}` : "••••••"}
                      </td>
                      <td className="px-5 py-4 text-ink-secondary sm:px-7">
                        {p.note || (isAr ? "توزيع أرباح" : "Profit distribution")}
                      </td>
                      <td className="px-5 py-4 sm:px-7">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-300/15 bg-brand-300/10 px-3 py-1.5 text-xs font-bold text-brand-200">
                          <CheckCircle2 className="h-3.5 w-3.5" /> {isAr ? "مدفوع" : "Paid"}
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
            title={isAr ? "لا توجد معاملات مسجلة" : "No transactions recorded"}
            description={
              isAr
                ? "ستظهر معاملاتك هنا بمجرد إتمامها من قِبل الإدارة."
                : "Your transactions will appear here once completed by management."
            }
          />
        )}
      </SectionCard>

      {/* المستندات */}
      <SectionCard className="p-5 sm:p-6">
        <SectionHeading
          icon={<FileText className="h-5 w-5" />}
          title={isAr ? "المستندات الرسمية" : "Official documents"}
          description={
            isAr
              ? "تحميل كشوف الحساب والعقود الموقعة."
              : "Download account statements and signed agreements."
          }
        />
        <div className="space-y-3">
          {[
            {
              href: "/portal/portfolio/print?type=annual",
              labelAr: "كشف الحساب السنوي",
              labelEn: "Annual account statement",
            },
            {
              href: "/portal/portfolio/print?type=detailed",
              labelAr: "كشف الحساب التفصيلي",
              labelEn: "Detailed account statement",
            },
          ].map((doc) => (
            <Link key={doc.href} href={doc.href} target="_blank" className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-raised/75 px-4 py-4 transition-all hover:border-brand-300/30 hover:bg-surface-raised">
              <div className="flex min-w-0 items-center gap-3">
                <span className="rounded-xl border border-info/10 bg-info/10 p-2.5 text-info"><FileText className="h-4 w-4" /></span>
                <span className="truncate text-xs font-bold text-ink sm:text-sm">
                  {isAr ? doc.labelAr : doc.labelEn}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-ink-tertiary transition-colors group-hover:text-brand-300">
                <span className="hidden text-[11px] font-bold sm:inline">
                  {isAr ? "تحميل PDF" : "Download PDF"}
                </span>
                <Download className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
