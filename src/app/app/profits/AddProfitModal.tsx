"use client";

import "@/lib/sync-bus";
import { useState } from "react";
import { X, AlertTriangle, Loader2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    title: "إضافة ربح",
    pickInvestor: "اختر مستثمراً",
    invalidAmount: "المبلغ يجب أن يكون أكبر من 0",
    saveFail: "حدث خطأ أثناء الحفظ",
    warn: "بعد الحفظ، لا يمكن تعديل القيد. للتصحيح، استخدم قيداً عكسياً.",
    investorLabel: "المستثمر *",
    amountLabel: "المبلغ (ر.س) *",
    dateLabel: "تاريخ الاستحقاق *",
    noteLabel: "ملاحظة",
    notePlaceholder: "توزيعات Q3 2026",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ...",
    confirm: "تأكيد وإضافة",
    close: "إغلاق",
  },
  en: {
    title: "Add profit",
    pickInvestor: "Select an investor",
    invalidAmount: "Amount must be greater than 0",
    saveFail: "An error occurred while saving",
    warn: "After saving, the entry cannot be edited. To correct it, use a reversing entry.",
    investorLabel: "Investor *",
    amountLabel: "Amount (SAR) *",
    dateLabel: "Due date *",
    noteLabel: "Note",
    notePlaceholder: "Q3 2026 distribution",
    cancel: "Cancel",
    saving: "Saving...",
    confirm: "Confirm & add",
    close: "Close",
  },
} as const;

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

export function AddProfitModal({
  investors,
  onClose,
  onSuccess,
}: {
  investors: any[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";

  const [investorId, setInvestorId] = useState(investors[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!investorId) return setError(t.pickInvestor);
    if (!amount || Number(amount) <= 0) return setError(t.invalidAmount);

    setLoading(true);
    const requestKey =
      idempotencyKey ||
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `profit-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    if (!idempotencyKey) setIdempotencyKey(requestKey);

    const res = await fetch("/api/profits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        investorId,
        amount: Number(amount),
        date,
        note,
        idempotencyKey: requestKey,
      }),
    });
    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t.saveFail);
      return;
    }

    onSuccess();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      dir={dir}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <TrendingUp className="h-5 w-5" />
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={submit}>
          <div className="space-y-4 p-6">
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{t.warn}</span>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.investorLabel}
              </label>
              <select
                value={investorId}
                onChange={(e) => setInvestorId(e.target.value)}
                className={inputCls}
              >
                {investors.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.amountLabel}
              </label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.dateLabel}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.noteLabel}
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.notePlaceholder}
                className={inputCls}
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              {t.cancel}
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {t.saving}
                </>
              ) : (
                t.confirm
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
