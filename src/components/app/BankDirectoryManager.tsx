"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, Globe2, Loader2, Pencil, Plus, Power, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type Country = { code: string; name: string; nameEn: string; flag: string; currency: string; isActive: boolean };
type Currency = { code: string; name: string; symbol?: string; isActive: boolean };
type Bank = { id: string; countryCode: string; name: string; nameEn: string; logoUrl: string; logoSourceUrl?: string; logoSourceKind?: string; logoVerified?: boolean; supportedCurrencies: string[]; isActive: boolean };
type DirectoryData = { countries: Country[]; banks: Bank[]; currencies: Currency[] };
const emptyBank = { countryCode: "SA", name: "", nameEn: "", logoUrl: "", supportedCurrencies: ["SAR"] as string[] };
const emptyCountry = { code: "", name: "", nameEn: "", flag: "", currency: "SAR" };
const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";

export default function BankDirectoryManager() {
  const [data, setData] = useState<DirectoryData>({ countries: [], banks: [], currencies: [] });
  const [tab, setTab] = useState<"banks" | "countries">("banks");
  const [bankForm, setBankForm] = useState(emptyBank);
  const [countryForm, setCountryForm] = useState(emptyCountry);
  const [editingBank, setEditingBank] = useState<string | null>(null);
  const [editingCountry, setEditingCountry] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/bank-directory", { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر تحميل دليل البنوك");
      setData({ countries: result.countries || [], banks: result.banks || [], currencies: result.currencies || [] });
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل الدليل"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save(payload: Record<string, unknown>) {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/bank-directory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر الحفظ");
      setNotice("تم حفظ بيانات دليل البنوك والعملات");
      await load();
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر الحفظ"); return false; }
    finally { setSaving(false); }
  }
  async function toggle(kind: "bank" | "country", item: Bank | Country) {
    try {
      const response = await fetch("/api/bank-directory", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, ...(kind === "bank" ? { id: (item as Bank).id } : { code: (item as Country).code }), isActive: !item.isActive }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر تغيير الحالة");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تغيير الحالة"); }
  }
  function submitBank(event: FormEvent) {
    event.preventDefault();
    void save({ kind: "bank", ...(editingBank ? { id: editingBank } : {}), ...bankForm }).then(ok => { if (ok) { setBankForm(emptyBank); setEditingBank(null); } });
  }
  function submitCountry(event: FormEvent) {
    event.preventDefault();
    void save({ kind: "country", ...countryForm }).then(ok => { if (ok) { setCountryForm(emptyCountry); setEditingCountry(null); } });
  }
  const activeCurrencies = data.currencies.filter(currency => currency.isActive && ["SAR", "AED", "KWD", "QAR", "BHD", "OMR", "USD"].includes(currency.code));
  const logoStats = {
    verified: data.banks.filter(bank => bank.logoVerified === true && !!bank.logoUrl).length,
    reference: data.banks.filter(bank => !!bank.logoUrl && bank.logoVerified !== true && bank.logoSourceKind !== "manager").length,
    manager: data.banks.filter(bank => !!bank.logoUrl && bank.logoSourceKind === "manager").length,
    missing: data.banks.filter(bank => !bank.logoUrl).length,
  };

  return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><Globe2 className="h-5 w-5 text-indigo-600"/><h2 className="text-lg font-bold text-slate-900">دليل البنوك حسب الدولة والعملات</h2></div><p className="mt-1 text-xs text-slate-500">إدارة دليل البنوك الخليجية، وربط كل بنك بالعملات التي أكدتم قبولها في حساباتكم.</p><p className="mt-2 text-[11px] text-slate-500">الشعارات: {logoStats.verified} موثق المصدر · {logoStats.reference} مرجعي يحتاج مراجعة · {logoStats.manager} أضافها المدير · {logoStats.missing} دون شعار</p></div><Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="h-4 w-4"/> تحديث</Button></div>
    {(error || notice) && <div className={`rounded-lg border p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error || notice}</div>}
    <div className="flex gap-2 border-b pb-3"><button type="button" onClick={() => setTab("banks")} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === "banks" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}><Building2 className="ml-1 inline h-4 w-4"/> البنوك والعملات</button><button type="button" onClick={() => setTab("countries")} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === "countries" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}><Globe2 className="ml-1 inline h-4 w-4"/> الدول</button></div>
    {tab === "banks" ? <>
      <form onSubmit={submitBank} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
        <h3 className="font-semibold sm:col-span-2">{editingBank ? "تعديل بيانات البنك" : "إضافة بنك إلى الدليل"}</h3>
        <label className="space-y-1 text-xs">الدولة<select required className={inputClass} value={bankForm.countryCode} onChange={e => { const country = data.countries.find(item => item.code === e.target.value); setBankForm({ ...bankForm, countryCode: e.target.value, supportedCurrencies: country ? [country.currency] : [] }); }}>{data.countries.filter(item => item.isActive).map(item => <option key={item.code} value={item.code}>{item.flag} {item.name}</option>)}</select></label>
        <label className="space-y-1 text-xs">اسم البنك بالعربية<input required maxLength={120} className={inputClass} value={bankForm.name} onChange={e => setBankForm({ ...bankForm, name: e.target.value })}/></label>
        <label className="space-y-1 text-xs">اسم البنك بالإنجليزية<input maxLength={120} className={inputClass} dir="ltr" value={bankForm.nameEn} onChange={e => setBankForm({ ...bankForm, nameEn: e.target.value })}/></label>
        <label className="space-y-1 text-xs">رابط شعار البنك HTTPS<input maxLength={1000} className={inputClass} dir="ltr" placeholder="https://..." value={bankForm.logoUrl} onChange={e => setBankForm({ ...bankForm, logoUrl: e.target.value })}/></label>
        {bankForm.logoUrl && <div className="flex items-center gap-3 rounded-lg border bg-white p-3 sm:col-span-2"><img src={bankForm.logoUrl} alt="معاينة شعار البنك" loading="lazy" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.visibility = "hidden"; }} className="h-14 w-24 rounded-md object-contain"/><span className="text-xs text-slate-600">معاينة الشعار قبل الحفظ. استخدم ملف الشعار الرسمي للبنك أو رابطاً موثوقاً.</span></div>}
        <div className="space-y-2 sm:col-span-2"><p className="text-xs font-semibold">العملات التي يدعمها البنك / تم التحقق من قبولها</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{activeCurrencies.map(currency => <label key={currency.code} className="flex items-center gap-2 rounded-lg border bg-white p-2 text-xs"><input type="checkbox" checked={bankForm.supportedCurrencies.includes(currency.code)} onChange={e => setBankForm(current => ({ ...current, supportedCurrencies: e.target.checked ? [...current.supportedCurrencies, currency.code] : current.supportedCurrencies.filter(code => code !== currency.code) }))}/>{currency.code} · {currency.name}</label>)}</div><p className="text-[11px] text-amber-700">لا تضف عملة لمجرد أن البنك يعمل في بلدها؛ فعّل فقط العملات التي يقبلها الحساب البنكي فعلياً.</p></div>
        <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={saving || !bankForm.supportedCurrencies.length}>{saving ? <Loader2 className="h-4 w-4 animate-spin"/> : <Plus className="h-4 w-4"/>}{editingBank ? "حفظ التعديلات" : "إضافة البنك"}</Button>{editingBank && <Button type="button" variant="outline" onClick={() => { setEditingBank(null); setBankForm(emptyBank); }}>إلغاء</Button>}</div>
      </form>
      {loading ? <p className="py-5 text-center text-sm text-slate-500">جارٍ التحميل...</p> : <div className="grid gap-3 md:grid-cols-2">{data.banks.map(bank => { const country = data.countries.find(item => item.code === bank.countryCode); return <article key={bank.id} className="flex items-start justify-between gap-3 rounded-xl border p-3"><div className="flex min-w-0 gap-3">{bank.logoUrl ? <img src={bank.logoUrl} alt={`شعار ${bank.name}`} loading="lazy" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.visibility = "hidden"; }} className="h-12 w-20 shrink-0 rounded-lg border bg-white p-1 object-contain"/> : <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700"><Building2 className="h-5 w-5"/></div>}<div className="min-w-0"><p className="font-semibold text-slate-900">{bank.name}</p><p className="text-xs text-slate-500">{country?.flag} {country?.name} · {bank.nameEn}</p>{bank.logoUrl && <div className="mt-1 flex items-center gap-2 text-[11px]">{bank.logoVerified ? <span className="font-semibold text-emerald-700">مصدر البنك موثق</span> : <span className="text-slate-500">{bank.logoSourceKind === "manager" ? "شعار أضافه المدير" : "شعار من مكتبة مرجعية"}</span>}{bank.logoSourceUrl && <a href={bank.logoSourceUrl} target="_blank" rel="noreferrer" className="text-indigo-700 underline">مصدر الشعار</a>}</div>}<div className="mt-2 flex flex-wrap gap-1">{bank.supportedCurrencies.map(code => <span key={code} className="rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold">{code}</span>)}</div><p className={`mt-2 text-xs ${bank.isActive ? "text-emerald-700" : "text-slate-500"}`}>{bank.isActive ? "نشط" : "معطل"}</p></div></div><div className="flex shrink-0 flex-col gap-1"><Button size="sm" variant="outline" onClick={() => { setEditingBank(bank.id); setBankForm({ countryCode: bank.countryCode, name: bank.name, nameEn: bank.nameEn, logoUrl: bank.logoUrl || "", supportedCurrencies: bank.supportedCurrencies || [] }); }}><Pencil className="h-3.5 w-3.5"/> تعديل</Button><Button size="sm" variant="outline" onClick={() => void toggle("bank", bank)}><Power className="h-3.5 w-3.5"/>{bank.isActive ? "تعطيل" : "تفعيل"}</Button></div></article>; })}</div>}
    </> : <>
      <form onSubmit={submitCountry} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><h3 className="font-semibold sm:col-span-2">{editingCountry ? "تعديل الدولة" : "إضافة دولة"}</h3>
        <label className="space-y-1 text-xs">رمز الدولة ISO<input required maxLength={2} minLength={2} className={inputClass} dir="ltr" value={countryForm.code} onChange={e => setCountryForm({ ...countryForm, code: e.target.value.toUpperCase() })}/></label>
        <label className="space-y-1 text-xs">اسم الدولة بالعربية<input required className={inputClass} value={countryForm.name} onChange={e => setCountryForm({ ...countryForm, name: e.target.value })}/></label>
        <label className="space-y-1 text-xs">اسم الدولة بالإنجليزية<input required className={inputClass} dir="ltr" value={countryForm.nameEn} onChange={e => setCountryForm({ ...countryForm, nameEn: e.target.value })}/></label>
        <label className="space-y-1 text-xs">العلم (Emoji)<input className={inputClass} value={countryForm.flag} onChange={e => setCountryForm({ ...countryForm, flag: e.target.value })}/></label>
        <label className="space-y-1 text-xs">العملة المحلية<select className={inputClass} value={countryForm.currency} onChange={e => setCountryForm({ ...countryForm, currency: e.target.value })}>{activeCurrencies.map(currency => <option key={currency.code} value={currency.code}>{currency.code} · {currency.name}</option>)}</select></label>
        <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin"/> : <Plus className="h-4 w-4"/>}{editingCountry ? "حفظ التعديلات" : "إضافة الدولة"}</Button>{editingCountry && <Button type="button" variant="outline" onClick={() => { setEditingCountry(null); setCountryForm(emptyCountry); }}>إلغاء</Button>}</div>
      </form>
      <div className="grid gap-3 sm:grid-cols-2">{data.countries.map(country => <article key={country.code} className="flex items-center justify-between rounded-xl border p-3"><div><p className="font-semibold">{country.flag} {country.name}</p><p className="text-xs text-slate-500" dir="ltr">{country.code} · {country.nameEn} · {country.currency}</p><p className="text-xs text-slate-500">{data.banks.filter(bank => bank.countryCode === country.code).length} بنك في الدليل</p></div><div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => { setEditingCountry(country.code); setCountryForm({ code: country.code, name: country.name, nameEn: country.nameEn, flag: country.flag, currency: country.currency }); }}>تعديل</Button><Button size="sm" variant="outline" onClick={() => void toggle("country", country)}><Power className="h-3.5 w-3.5"/>{country.isActive ? "تعطيل" : "تفعيل"}</Button></div></article>)}</div>
    </>}
  </section>;
}
