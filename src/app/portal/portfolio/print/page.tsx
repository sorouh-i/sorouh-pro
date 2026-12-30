"use client";
import { useEffect, useState } from "react";
import { Printer, ArrowRight } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

function fmtSAR(value: number, isAr: boolean): string {
  const n = Number(value) || 0;
  const formatted = n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return isAr ? `${formatted} ر.س` : `SAR ${formatted}`;
}

export default function PrintPortfolioPage() {
  const [data, setData] = useState<any>(null);
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  useEffect(() => {
    fetch("/api/portal/data", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data || data.error) {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        lang={language}
        className="p-10 text-center text-ink-tertiary"
      >
        {isAr ? "جارٍ التحميل..." : "Loading..."}
      </div>
    );
  }

  const { investor, profits } = data;

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="force-light mx-auto max-w-4xl bg-surface p-8"
    >
      <div className="no-print mb-6 flex items-center justify-between border-b border-line pb-4">
        <button
          onClick={() => window.close()}
          className="flex items-center gap-1 text-sm font-medium text-ink-tertiary hover:text-ink"
        >
          <ArrowRight className={cn("h-4 w-4", isAr && "rotate-180")} />{" "}
          {isAr ? "إغلاق" : "Close"}
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-on-brand hover:bg-brand-700"
        >
          <Printer className="h-4 w-4" />{" "}
          {isAr ? "طباعة / حفظ PDF" : "Print / Save PDF"}
        </button>
      </div>

      <div className="mb-8 flex items-center justify-between border-b-2 border-brand-600 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-brand-600" />
            <h1 className="text-2xl font-bold text-ink">
              {isAr ? "صروح الاستثمار | SOROUH" : "SOROUH | Sorouh Investment"}
            </h1>
          </div>
          <p className="mt-2 text-base text-ink-tertiary">
            {isAr ? "كشف حساب المستثمر" : "Investor account statement"}
          </p>
        </div>
        <div className="space-y-1 text-left text-xs text-ink-muted">
          <p>
            {isAr ? "تاريخ الإصدار:" : "Issue date:"}{" "}
            {new Date().toLocaleDateString(locale)}
          </p>
          <p>
            {isAr ? "الوقت:" : "Time:"}{" "}
            {new Date().toLocaleTimeString(locale, {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      </div>

      <div className="mb-6 rounded-lg border-2 border-ink p-4">
        <h2 className="mb-3 text-lg font-bold text-ink">
          {isAr ? "بيانات المستثمر" : "Investor information"}
        </h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-ink-tertiary">{isAr ? "الاسم:" : "Name:"}</span>{" "}
            <span className="font-medium text-ink">{investor.name}</span>
          </div>
          <div>
            <span className="text-ink-tertiary">
              {isAr ? "البريد:" : "Email:"}
            </span>{" "}
            <span className="font-medium text-ink">{investor.email}</span>
          </div>
          <div>
            <span className="text-ink-tertiary">
              {isAr ? "تاريخ الانضمام:" : "Join date:"}
            </span>{" "}
            <span className="font-medium text-ink">{investor.joinedAt}</span>
          </div>
          <div>
            <span className="text-ink-tertiary">
              {isAr ? "الحالة:" : "Status:"}
            </span>{" "}
            <span className="font-medium text-ink">
              {investor.status === "active"
                ? isAr
                  ? "نشط"
                  : "Active"
                : isAr
                  ? "معلق"
                  : "Suspended"}
            </span>
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-line p-4">
          <p className="text-xs text-ink-tertiary">
            {isAr ? "الرصيد الحالي" : "Current balance"}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
            {fmtSAR(investor.balance, isAr)}
          </p>
        </div>
        <div className="rounded-lg border border-line p-4">
          <p className="text-xs text-ink-tertiary">
            {isAr ? "إجمالي الأرباح" : "Total profits"}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-brand-600">
            {fmtSAR(investor.totalProfits, isAr)}
          </p>
        </div>
      </div>

      <h3 className="mb-2 text-lg font-bold text-ink">
        {isAr ? "سجل الأرباح" : "Profit history"}
      </h3>
      {profits.length === 0 ? (
        <p className="text-sm text-ink-muted">
          {isAr ? "لا توجد أرباح مسجلة." : "No profits recorded."}
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="table-standard">
            <thead>
              <tr>
                <th>{isAr ? "التاريخ" : "Date"}</th>
                <th>{isAr ? "المبلغ" : "Amount"}</th>
                <th>{isAr ? "الملاحظة" : "Note"}</th>
              </tr>
            </thead>
            <tbody>
              {profits.map((p: any) => (
                <tr key={p.id}>
                  <td className="tabular-nums">{p.date}</td>
                  <td className="tabular-nums text-brand-600">
                    {fmtSAR(p.amount, isAr)}
                  </td>
                  <td>{p.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-12 border-t border-line pt-6 text-center text-xs text-ink-muted">
        <p>
          {isAr
            ? "هذا الكشف صادر عن صروح الاستثمار | SOROUH — نظام إدارة علاقات المستثمرين"
            : "This statement is issued by SOROUH — Investor relationship management system"}
        </p>
        <p className="mt-1">
          © {new Date().getFullYear()}{" "}
          {isAr
            ? "صروح الاستثمار | SOROUH. جميع الحقوق محفوظة."
            : "SOROUH. All rights reserved."}
        </p>
      </div>
    </div>
  );
}
