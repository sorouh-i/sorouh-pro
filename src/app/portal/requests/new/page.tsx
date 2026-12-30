"use client";

import Link from "next/link";
import {
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronLeft,
} from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

export default function NewRequestPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="mx-auto max-w-2xl p-4 sm:p-6"
    >
      <Link
        href="/portal/dashboard"
        className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ChevronLeft
          className={cn("h-4 w-4", isAr ? "rotate-180" : "rotate-0")}
        />
        {isAr ? "رجوع للوحة التحكم" : "Back to dashboard"}
      </Link>

      <div className="mt-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10">
            <Wallet className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold !text-white">
              {isAr ? "إنشاء طلب جديد" : "Create a new request"}
            </h1>
            <p className="text-sm text-slate-300">
              {isAr
                ? "اختر نوع العملية ثم أكمل البيانات"
                : "Choose the transaction type and complete the details"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <Link
          href="/portal/deposit"
          className="group flex w-full items-center gap-4 rounded-2xl border-2 border-slate-200 bg-white p-5 transition hover:border-emerald-500 hover:shadow-md"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ArrowDownToLine className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="text-base font-bold text-slate-900">
              {isAr ? "إيداع" : "Deposit"}
            </p>
            <p className="text-xs text-slate-500">
              {isAr
                ? "أضف مبلغًا إلى محفظتك الاستثمارية"
                : "Add funds to your investment portfolio"}
            </p>
          </div>
          <ChevronLeft
            className={cn(
              "h-5 w-5 text-slate-300 transition group-hover:text-emerald-500",
              !isAr && "rotate-180"
            )}
          />
        </Link>

        <Link
          href="/portal/withdraw"
          className="group flex w-full items-center gap-4 rounded-2xl border-2 border-slate-200 bg-white p-5 transition hover:border-rose-500 hover:shadow-md"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <ArrowUpFromLine className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="text-base font-bold text-slate-900">
              {isAr ? "سحب" : "Withdrawal"}
            </p>
            <p className="text-xs text-slate-500">
              {isAr
                ? "اسحب مبلغًا من محفظتك"
                : "Withdraw funds from your portfolio"}
            </p>
          </div>
          <ChevronLeft
            className={cn(
              "h-5 w-5 text-slate-300 transition group-hover:text-rose-500",
              !isAr && "rotate-180"
            )}
          />
        </Link>
      </div>

      <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        <p className="font-bold text-slate-700">
          {isAr ? "ملاحظة" : "Note"}
        </p>
        <p className="mt-1">
          {isAr
            ? "لا تُخصم المبالغ من رصيدك إلا بعد موافقة المدير على طلب السحب. الطلبات المعلقة لا تؤثر على رصيدك المتاح."
            : "Amounts are only deducted from your balance after the manager approves the withdrawal request. Pending requests do not affect your available balance."}
        </p>
      </div>
    </div>
  );
}
