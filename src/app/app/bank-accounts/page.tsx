"use client";

import "@/lib/sync-bus";

import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { AlertTriangle, CreditCard, Loader2, Plus, RefreshCw, ShieldCheck, Star, Archive, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import PaymentCatalogManager from "@/components/app/PaymentCatalogManager";
import BankDirectoryManager from "@/components/app/BankDirectoryManager";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

type BankAccount = {
  id: string;
  bankName?: string;
  accountHolder?: string;
  iban?: string;
  bankDirectoryId?: string;
  bankCountryCode?: string;
  swiftCode?: string;
  currency: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt?: string;
  accountType?: "bank" | "platform";
  platformName?: string;
  platformAccount?: string;
  walletAddress?: string;
  network?: string;
  logoUrl?: string;
  min?: number;
  max?: number;
  decimals?: number;
  usdRate?: number;
  archivedAt?: string;
  issues?: string[];
};

const currencies = ["SAR", "AED", "KWD", "QAR", "BHD", "OMR"];
const emptyForm = { accountType: "bank", bankName: "", accountHolder: "", iban: "", swiftCode: "", currency: "SAR", isDefault: false, bankDirectoryId: "", bankCountryCode: "SA", platformName: "", platformAccount: "", network: "", min: 1, max: 100000, decimals: 6, usdRate: 1, logoUrl: "" };
type DirectoryBank = { id: string; countryCode: string; name: string; supportedCurrencies: string[]; logoUrl?: string };

const dict = {
  ar: {
    errLoad: "تعذر تحميل الحسابات البنكية",
    errConn: "تعذر الاتصال بالخادم",
    errAdd: "فشلت إضافة الحساب",
    errUpdate: "تعذر تحديث الحساب",
    errArchive: "تعذرت أرشفة الحساب",
    noticeUpdated: "تم تحديث بيانات الحساب البنكي",
    noticeAdded: "تمت إضافة الحساب البنكي بنجاح",
    noticeAccUpdated: "تم تحديث الحساب البنكي",
    noticeArchived: "تمت أرشفة الحساب مع الاحتفاظ بسجله",
    archiveConfirm: "أرشفة وجهة {name}؟ ستبقى محفوظة للرجوع إلى الطلبات التاريخية.",

    title: "الحسابات البنكية للشركة",
    subtitle: "إدارة وجهات الإيداع التي تظهر للمستثمرين، مع الاحتفاظ بالحسابات المؤرشفة وسجلها.",
    refresh: "تحديث",
    addAccount: "إضافة حساب",

    kpiTotal: "إجمالي الحسابات",
    kpiActive: "الحسابات النشطة",
    kpiInvalid: "تحتاج إلى تصحيح",

    formEditTitle: "تعديل بيانات وجهة الإيداع",
    formAddTitle: "إضافة وجهة إيداع",
    formTypeLabel: "نوع الوجهة",
    formTypeBank: "حساب بنكي",
    formTypePlatform: "منصة / محفظة رقمية",

    formPlatformName: "اسم المنصة *",
    formPlatformAccount: "عنوان الاستقبال / المحفظة *",
    formNetwork: "الشبكة *",
    formCurrency: "العملة *",
    formMin: "الحد الأدنى",
    formMax: "الحد الأقصى",
    formDecimals: "دقة العملة",
    formUsdRate: "سعر العملة مقابل الدولار",
    formLogoUrl: "رابط الشعار HTTPS",

    formDirectoryPick: "اختيار البنك من الدليل",
    formDirectoryManual: "— إدخال يدوي / بنك غير مدرج —",
    formBankName: "اسم البنك *",
    formAccountHolder: "اسم صاحب الحساب *",
    formIban: "IBAN *",
    formSwift: "SWIFT (اختياري)",
    formCurrencyNote: "العملات المعروضة هي العملات التي اعتمدها المدير لهذا البنك في دليل البنوك.",
    formDefault: "اجعل هذا الحساب الافتراضي",

    cancel: "إلغاء",
    saving: "جارٍ الحفظ",
    saveChanges: "حفظ التعديلات",
    saveAccount: "حفظ الحساب",

    loading: "جارٍ تحميل الحسابات",
    empty: "لا توجد حسابات بنكية مسجلة بعد.",

    noName: "حساب بدون اسم",
    noCurrency: "عملة غير محددة",
    platform: "منصة",
    noHolder: "صاحب الحساب غير محدد",
    badgeDefault: "افتراضي",
    badgeArchived: "مؤرشف/معطل",
    badgeActive: "نشط",
    logoAlt: "شعار {name}",

    invalidTitle: "لن يظهر هذا الحساب للمستثمرين حتى تصحيح البيانات",
    validCheck: "اجتاز فحوصات الحقول الأساسية",

    editBtn: "تعديل البيانات",
    setDefaultBtn: "تعيين افتراضي",
    reactivateBtn: "إعادة تفعيل",
    disableBtn: "تعطيل",
    archiveBtn: "أرشفة",
  },
  en: {
    errLoad: "Could not load bank accounts",
    errConn: "Could not connect to server",
    errAdd: "Failed to add account",
    errUpdate: "Could not update account",
    errArchive: "Could not archive account",
    noticeUpdated: "Bank account details updated",
    noticeAdded: "Bank account added successfully",
    noticeAccUpdated: "Bank account updated",
    noticeArchived: "Account archived with its record kept",
    archiveConfirm: "Archive destination {name}? It stays stored for historic requests.",

    title: "Company bank accounts",
    subtitle: "Manage deposit destinations shown to investors, keeping archived accounts and their history.",
    refresh: "Refresh",
    addAccount: "Add account",

    kpiTotal: "Total accounts",
    kpiActive: "Active accounts",
    kpiInvalid: "Needs fixing",

    formEditTitle: "Edit deposit destination",
    formAddTitle: "Add deposit destination",
    formTypeLabel: "Destination type",
    formTypeBank: "Bank account",
    formTypePlatform: "Platform / digital wallet",

    formPlatformName: "Platform name *",
    formPlatformAccount: "Receiving address / wallet *",
    formNetwork: "Network *",
    formCurrency: "Currency *",
    formMin: "Minimum",
    formMax: "Maximum",
    formDecimals: "Currency decimals",
    formUsdRate: "Rate vs USD",
    formLogoUrl: "Logo URL (HTTPS)",

    formDirectoryPick: "Pick bank from directory",
    formDirectoryManual: "— Manual / bank not listed —",
    formBankName: "Bank name *",
    formAccountHolder: "Account holder *",
    formIban: "IBAN *",
    formSwift: "SWIFT (optional)",
    formCurrencyNote: "Currencies shown are the ones the admin approved for this bank in the bank directory.",
    formDefault: "Set this account as default",

    cancel: "Cancel",
    saving: "Saving",
    saveChanges: "Save changes",
    saveAccount: "Save account",

    loading: "Loading accounts",
    empty: "No bank accounts registered yet.",

    noName: "Unnamed account",
    noCurrency: "No currency",
    platform: "Platform",
    noHolder: "Holder not set",
    badgeDefault: "Default",
    badgeArchived: "Archived/disabled",
    badgeActive: "Active",
    logoAlt: "{name} logo",

    invalidTitle: "This account won't appear to investors until data is fixed",
    validCheck: "Basic field checks passed",

    editBtn: "Edit details",
    setDefaultBtn: "Set default",
    reactivateBtn: "Reactivate",
    disableBtn: "Disable",
    archiveBtn: "Archive",
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

export default function CompanyBankAccountsPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";

  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [directoryBanks, setDirectoryBanks] = useState<DirectoryBank[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/company-bank-accounts", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.errLoad);
      setAccounts(Array.isArray(data.managementAccounts) ? data.managementAccounts : (data.accounts || []));
      const directoryResponse = await fetch("/api/bank-directory", { cache: "no-store" });
      const directoryData = await directoryResponse.json().catch(() => ({}));
      setDirectoryBanks(directoryResponse.ok && Array.isArray(directoryData.banks) ? directoryData.banks : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errConn);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(editingId ? `/api/company-bank-accounts/${encodeURIComponent(editingId)}` : "/api/company-bank-accounts", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.errAdd);
      setForm(emptyForm); setEditingId(null); setFormOpen(false);
      setNotice(editingId ? t.noticeUpdated : t.noticeAdded);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errAdd);
    } finally { setSaving(false); }
  }

  async function updateAccount(account: BankAccount, changes: Record<string, unknown>) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/company-bank-accounts/${encodeURIComponent(account.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.errUpdate);
      setNotice(t.noticeAccUpdated);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errUpdate);
    }
  }

  async function archiveAccount(account: BankAccount) {
    const name = account.platformName || account.bankName || account.id;
    if (!confirm(t.archiveConfirm.replace("{name}", name))) return;
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/company-bank-accounts/${encodeURIComponent(account.id)}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.errArchive);
      setNotice(t.noticeArchived);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errArchive);
    }
  }

  const activeCount = accounts.filter((account) => account.isActive !== false).length;
  const invalidCount = accounts.filter((account) => account.isActive !== false && (account.issues || []).length > 0).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6" dir={dir} lang={language}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.title}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> {t.refresh}
          </Button>
          <Button onClick={() => { setEditingId(null); setForm(emptyForm); setFormOpen((value) => !value); }}>
            <Plus className="h-4 w-4" /> {t.addAccount}
          </Button>
        </div>
      </div>

      {(error || notice) && (
        <div
          className={cn(
            "rounded-xl border px-4 py-3 text-sm",
            error
              ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
          )}
        >
          {error || notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.kpiTotal}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{accounts.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.kpiActive}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.kpiInvalid}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">{invalidCount}</p>
        </div>
      </div>

      {formOpen && (
        <form
          onSubmit={saveAccount}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm dark:border-blue-900/50 dark:bg-slate-800"
        >
          <h2 className="mb-4 font-bold text-slate-900 dark:text-white">
            {editingId ? t.formEditTitle : t.formAddTitle}
          </h2>

          {!editingId && (
            <label className="mb-3 block space-y-1 text-sm text-slate-700 dark:text-slate-300">
              <span>{t.formTypeLabel}</span>
              <select
                value={form.accountType}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm({ ...form, accountType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="bank">{t.formTypeBank}</option>
                <option value="platform">{t.formTypePlatform}</option>
              </select>
            </label>
          )}

          {form.accountType === "platform" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formPlatformName}</span>
                <input
                  required
                  value={form.platformName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, platformName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formPlatformAccount}</span>
                <input
                  required
                  dir="ltr"
                  value={form.platformAccount}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, platformAccount: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formNetwork}</span>
                <input
                  required
                  value={form.network}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, network: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formCurrency}</span>
                <select
                  value={form.currency}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm({ ...form, currency: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option>USDT</option>
                  <option>BTC</option>
                  <option>ETH</option>
                </select>
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formMin}</span>
                <input
                  type="number" min="0.00000001" step="any"
                  value={form.min}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, min: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formMax}</span>
                <input
                  type="number" min="0.00000001" step="any"
                  value={form.max}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, max: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formDecimals}</span>
                <input
                  type="number" min="0" max="12"
                  value={form.decimals}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, decimals: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formUsdRate}</span>
                <input
                  type="number" min="0.00000001" step="any"
                  value={form.usdRate}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, usdRate: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300 sm:col-span-2">
                <span>{t.formLogoUrl}</span>
                <input
                  dir="ltr"
                  value={form.logoUrl}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, logoUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300 sm:col-span-2">
                <span>{t.formDirectoryPick}</span>
                <select
                  value={form.bankDirectoryId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    const bank = directoryBanks.find((item) => item.id === e.target.value);
                    setForm({
                      ...form,
                      bankDirectoryId: bank?.id || "",
                      bankCountryCode: bank?.countryCode || "",
                      bankName: bank?.name || form.bankName,
                      currency: bank?.supportedCurrencies?.[0] || form.currency,
                      logoUrl: bank?.logoUrl || form.logoUrl,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">{t.formDirectoryManual}</option>
                  {directoryBanks.filter((bank) => bank.supportedCurrencies?.length).map((bank) => (
                    <option key={bank.id} value={bank.id}>{bank.name} · {bank.countryCode}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formBankName}</span>
                <input
                  required maxLength={120}
                  value={form.bankName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formAccountHolder}</span>
                <input
                  required maxLength={120}
                  value={form.accountHolder}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, accountHolder: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300 sm:col-span-2">
                <span>{t.formIban}</span>
                <input
                  required maxLength={34} dir="ltr"
                  value={form.iban}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, iban: e.target.value.toUpperCase() })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formSwift}</span>
                <input
                  maxLength={11} dir="ltr"
                  value={form.swiftCode}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, swiftCode: e.target.value.toUpperCase() })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                <span>{t.formCurrency}</span>
                <select
                  value={form.currency}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm({ ...form, currency: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {(form.bankDirectoryId
                    ? (directoryBanks.find((bank) => bank.id === form.bankDirectoryId)?.supportedCurrencies || [])
                    : currencies
                  ).map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
                {form.bankDirectoryId && (
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{t.formCurrencyNote}</span>
                )}
              </label>
            </div>
          )}

          {form.accountType === "bank" && (
            <label className="mt-4 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, isDefault: e.target.checked })}
              />
              {t.formDefault}
            </label>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => { setFormOpen(false); setEditingId(null); }}
              disabled={saving}
            >
              {t.cancel}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> {t.saving}</>
              ) : editingId ? (
                t.saveChanges
              ) : (
                t.saveAccount
              )}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center gap-2 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> {t.loading}
        </div>
      ) : accounts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          {t.empty}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {accounts.map((account) => {
            const invalid = (account.issues || []).length > 0;
            const displayName =
              account.accountType === "platform"
                ? (account.platformName || t.noName)
                : (account.bankName || t.noName);
            const displayHolder =
              account.accountType === "platform"
                ? (account.network || t.platform)
                : (account.accountHolder || t.noHolder);
            return (
              <article
                key={account.id}
                className={cn(
                  "rounded-2xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:bg-slate-800",
                  account.isActive === false
                    ? "border-slate-200 opacity-75 dark:border-slate-700"
                    : invalid
                      ? "border-amber-300 dark:border-amber-900/50"
                      : "border-slate-200 dark:border-slate-700"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-bold text-slate-900 dark:text-white">{displayName}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {account.currency || t.noCurrency} · {displayHolder}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {account.isDefault && (
                      <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-400">
                        <Star className={cn("inline h-3 w-3", isAr ? "ml-1" : "mr-1")} /> {t.badgeDefault}
                      </span>
                    )}
                    {account.isActive === false ? (
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {t.badgeArchived}
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                        {t.badgeActive}
                      </span>
                    )}
                  </div>
                </div>

                {account.logoUrl && (
                  <img
                    src={account.logoUrl}
                    alt={t.logoAlt.replace("{name}", displayName)}
                    className="mt-3 h-8 max-w-24 object-contain"
                  />
                )}

                <p
                  dir="ltr"
                  className="mt-4 break-all rounded-lg bg-slate-50 px-3 py-2 text-left font-mono text-sm text-slate-700 dark:bg-slate-900/50 dark:text-slate-300"
                >
                  {account.accountType === "platform"
                    ? (account.walletAddress || account.platformAccount || "—")
                    : (account.iban || "—")}
                </p>

                {account.swiftCode && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    SWIFT: <span dir="ltr" className="font-mono">{account.swiftCode}</span>
                  </p>
                )}

                {invalid && account.isActive !== false && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                    <p className="mb-1 flex items-center gap-1 font-bold">
                      <AlertTriangle className="h-4 w-4" /> {t.invalidTitle}
                    </p>
                    <ul className="list-inside list-disc">
                      {account.issues?.map((issue) => <li key={issue}>{issue}</li>)}
                    </ul>
                  </div>
                )}

                {!invalid && account.isActive !== false && (
                  <p className="mt-3 flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-4 w-4" /> {t.validCheck}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-700">
                  {account.isActive !== false && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingId(account.id);
                        setForm(
                          account.accountType === "platform"
                            ? {
                                ...emptyForm,
                                accountType: "platform",
                                platformName: account.platformName || "",
                                platformAccount: account.platformAccount || account.walletAddress || "",
                                network: account.network || "",
                                currency: account.currency || "USDT",
                                min: account.min || 1,
                                max: account.max || 100000,
                                decimals: account.decimals ?? 6,
                                usdRate: account.usdRate || 1,
                                logoUrl: account.logoUrl || "",
                              }
                            : {
                                ...emptyForm,
                                accountType: "bank",
                                bankName: account.bankName || "",
                                accountHolder: account.accountHolder || "",
                                iban: account.iban || "",
                                swiftCode: account.swiftCode || "",
                                currency: account.currency || "SAR",
                                isDefault: !!account.isDefault,
                                bankDirectoryId: account.bankDirectoryId || "",
                                bankCountryCode: account.iban?.replace(/\s+/g, "").slice(0, 2).toUpperCase() || account.bankCountryCode || "SA",
                                logoUrl: account.logoUrl || "",
                              }
                        );
                        setFormOpen(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      {t.editBtn}
                    </Button>
                  )}
                  {account.isActive !== false && !account.isDefault && (
                    <Button size="sm" variant="outline" onClick={() => void updateAccount(account, { isDefault: true })}>
                      {t.setDefaultBtn}
                    </Button>
                  )}
                  {account.isActive === false && (
                    <Button size="sm" variant="outline" onClick={() => void updateAccount(account, { isActive: true })}>
                      <Power className="h-3.5 w-3.5" /> {t.reactivateBtn}
                    </Button>
                  )}
                  {account.isActive !== false && (
                    <Button size="sm" variant="outline" onClick={() => void updateAccount(account, { isActive: false })}>
                      <Power className="h-3.5 w-3.5" /> {t.disableBtn}
                    </Button>
                  )}
                  {account.isActive !== false && (
                    <Button size="sm" variant="danger" onClick={() => void archiveAccount(account)}>
                      <Archive className="h-3.5 w-3.5" /> {t.archiveBtn}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="space-y-6 border-t border-slate-200 pt-6 dark:border-slate-700">
        <BankDirectoryManager />
        <PaymentCatalogManager />
      </div>
    </div>
  );
}
