"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Coins, Globe, Loader2, Plus, Power, RefreshCw, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

type CatalogMethod = { id: string; name: string; currency: string; network: string; depositAddress: string; min: number; max: number; decimals: number; usdRate: number; eta: string; logoUrl?: string; isActive: boolean; depositEnabled: boolean; withdrawEnabled: boolean };
type CatalogPlatform = { id: string; name: string; logoUrl?: string; isActive: boolean };
type CatalogCurrency = { code: string; name: string; symbol: string; decimals: number; logoUrl?: string; isActive: boolean };
type CatalogData = { methods: CatalogMethod[]; platforms: CatalogPlatform[]; currencies: CatalogCurrency[] };
const emptyMethod = { name: "", currency: "USDT", network: "TRC20", depositAddress: "", min: "1", max: "100000", decimals: "6", usdRate: "1", eta: "مراجعة يدوية", logoUrl: "", depositEnabled: true, withdrawEnabled: true };

export default function PaymentCatalogManager() {
  const [data, setData] = useState<CatalogData>({ methods: [], platforms: [], currencies: [] });
  const [tab, setTab] = useState<"methods" | "platforms" | "currencies">("methods");
  const [methodForm, setMethodForm] = useState(emptyMethod);
  const [platformForm, setPlatformForm] = useState({ name: "", logoUrl: "" });
  const [currencyForm, setCurrencyForm] = useState({ code: "SAR", name: "", symbol: "", decimals: "2", logoUrl: "" });
  const [editingMethod, setEditingMethod] = useState<string | null>(null);
  const [editingPlatform, setEditingPlatform] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/payment-catalog", { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر تحميل كتالوج وسائل الدفع");
      setData({ methods: result.methods || [], platforms: result.platforms || [], currencies: result.currencies || [] });
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل البيانات"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save(payload: Record<string, unknown>) {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/payment-catalog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر الحفظ");
      setNotice("تم حفظ بيانات الكتالوج وربطها بخيارات الطلبات الجديدة");
      await load();
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر الحفظ"); return false; }
    finally { setSaving(false); }
  }
  async function toggle(kind: string, item: { id?: string; code?: string; isActive: boolean }) {
    setError("");
    try {
      const response = await fetch("/api/payment-catalog", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id: item.id, code: item.code, isActive: !item.isActive }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر تغيير الحالة");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تغيير الحالة"); }
  }
  async function submitMethod(event: FormEvent) {
    event.preventDefault();
    const ok = await save({ kind: "method", ...(editingMethod ? { id: editingMethod } : {}), ...methodForm, min: Number(methodForm.min), max: Number(methodForm.max), decimals: Number(methodForm.decimals), usdRate: Number(methodForm.usdRate) });
    if (ok) { setMethodForm(emptyMethod); setEditingMethod(null); }
  }
  async function submitPlatform(event: FormEvent) {
    event.preventDefault();
    const ok = await save({ kind: "platform", ...(editingPlatform ? { id: editingPlatform } : {}), ...platformForm });
    if (ok) { setPlatformForm({ name: "", logoUrl: "" }); setEditingPlatform(null); }
  }
  async function submitCurrency(event: FormEvent) {
    event.preventDefault();
    const ok = await save({ kind: "currency", ...currencyForm, decimals: Number(currencyForm.decimals) });
    if (ok) setCurrencyForm({ code: "SAR", name: "", symbol: "", decimals: "2", logoUrl: "" });
  }
  const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
  return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">المنصات والعملات الرقمية والعملات المدعومة</h2><p className="mt-1 text-xs text-slate-500">تُحفظ في قاعدة البيانات وتُستخدم مباشرة في نماذج الإيداع والسحب.</p></div><Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="h-4 w-4" /> تحديث</Button></div>
    {(error || notice) && <div className={`rounded-lg border p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error || notice}</div>}
    <div className="flex flex-wrap gap-2 border-b pb-3">{([{ id: "methods", label: "الأصول والشبكات", icon: Coins }, { id: "platforms", label: "منصات التحويل", icon: Globe }, { id: "currencies", label: "العملات", icon: Wallet }] as const).map((item) => { const Icon = item.icon; return <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${tab === item.id ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}><Icon className="h-4 w-4" />{item.label}</button>; })}</div>
    {tab === "methods" && <>
      <form onSubmit={submitMethod} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
        <h3 className="font-semibold sm:col-span-2">{editingMethod ? "تعديل أصل / شبكة" : "إضافة أصل / شبكة جديدة"}</h3>
        <label className="space-y-1 text-xs">اسم الأصل<input className={input} required value={methodForm.name} onChange={e => setMethodForm({ ...methodForm, name: e.target.value })} placeholder="Tether / Bitcoin" /></label>
        <label className="space-y-1 text-xs">رمز العملة<input className={input} required value={methodForm.currency} onChange={e => setMethodForm({ ...methodForm, currency: e.target.value.toUpperCase() })} placeholder="USDT" /></label>
        <label className="space-y-1 text-xs">الشبكة<select className={input} required value={methodForm.network} onChange={e => setMethodForm({ ...methodForm, network: e.target.value })}>{["TRC20", "ERC20", "BEP20", "Polygon", "Bitcoin", "Solana"].map(network => <option key={network} value={network}>{network}</option>)}</select></label>
        <label className="space-y-1 text-xs">رابط الشعار HTTPS<input className={input} value={methodForm.logoUrl} onChange={e => setMethodForm({ ...methodForm, logoUrl: e.target.value })} placeholder="https://..." dir="ltr" /></label>
        <label className="space-y-1 text-xs sm:col-span-2">عنوان استقبال الإيداع<input className={input} value={methodForm.depositAddress} onChange={e => setMethodForm({ ...methodForm, depositAddress: e.target.value })} placeholder="عنوان المحفظة الذي يظهر بعد اختيار الشبكة" dir="ltr" /></label>
        <label className="space-y-1 text-xs">الحد الأدنى<input className={input} type="number" min="0.00000001" step="any" required value={methodForm.min} onChange={e => setMethodForm({ ...methodForm, min: e.target.value })} /></label>
        <label className="space-y-1 text-xs">الحد الأقصى<input className={input} type="number" min="0.00000001" step="any" required value={methodForm.max} onChange={e => setMethodForm({ ...methodForm, max: e.target.value })} /></label>
        <label className="space-y-1 text-xs">المنازل العشرية<input className={input} type="number" min="0" max="12" required value={methodForm.decimals} onChange={e => setMethodForm({ ...methodForm, decimals: e.target.value })} /></label>
        <label className="space-y-1 text-xs">سعر الوحدة بالدولار<input className={input} type="number" min="0.00000001" step="any" required value={methodForm.usdRate} onChange={e => setMethodForm({ ...methodForm, usdRate: e.target.value })} /></label>
        <label className="space-y-1 text-xs sm:col-span-2">المدة التقديرية<input className={input} value={methodForm.eta} onChange={e => setMethodForm({ ...methodForm, eta: e.target.value })} /></label>
        <div className="flex flex-wrap gap-4 text-xs sm:col-span-2"><label className="flex items-center gap-2"><input type="checkbox" checked={methodForm.depositEnabled} onChange={e => setMethodForm({ ...methodForm, depositEnabled: e.target.checked })} /> متاح للإيداع</label><label className="flex items-center gap-2"><input type="checkbox" checked={methodForm.withdrawEnabled} onChange={e => setMethodForm({ ...methodForm, withdrawEnabled: e.target.checked })} /> متاح للسحب</label></div>
        <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{editingMethod ? "حفظ التعديلات" : "إضافة الأصل"}</Button>{editingMethod && <Button type="button" variant="outline" onClick={() => { setEditingMethod(null); setMethodForm(emptyMethod); }}>إلغاء</Button>}</div>
      </form>
      {loading ? <p className="py-6 text-center text-sm text-slate-500">جارٍ التحميل...</p> : <div className="grid gap-3 md:grid-cols-2">{data.methods.map(item => <article key={item.id} className="flex items-start justify-between gap-3 rounded-xl border p-3"><div className="flex min-w-0 items-start gap-3">{item.logoUrl ? <img src={item.logoUrl} alt="" className="h-10 w-10 rounded-lg object-contain" /> : <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100"><Coins className="h-5 w-5" /></div>}<div className="min-w-0"><p className="font-bold">{item.name} · {item.currency}</p><p className="text-xs text-slate-500">{item.network} · {item.min}–{item.max} · {item.decimals} منازل</p><p className="mt-1 text-[11px] text-slate-500">{item.depositEnabled ? "إيداع" : "—"} {item.withdrawEnabled ? "· سحب" : ""}</p></div></div><div className="flex shrink-0 flex-col gap-1"><Button size="sm" variant="outline" onClick={() => { setEditingMethod(item.id); setMethodForm({ name: item.name, currency: item.currency, network: item.network, depositAddress: item.depositAddress || "", min: String(item.min), max: String(item.max), decimals: String(item.decimals), usdRate: String(item.usdRate), eta: item.eta || "", logoUrl: item.logoUrl || "", depositEnabled: item.depositEnabled !== false, withdrawEnabled: item.withdrawEnabled !== false }); }}>تعديل</Button><Button size="sm" variant="outline" onClick={() => void toggle("method", item)}><Power className="h-3 w-3" />{item.isActive ? "تعطيل" : "تفعيل"}</Button></div></article>)}</div>}
    </>}
    {tab === "platforms" && <>
      <form onSubmit={submitPlatform} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><h3 className="font-semibold sm:col-span-2">{editingPlatform ? "تعديل منصة" : "إضافة منصة تحويل"}</h3><label className="space-y-1 text-xs">اسم المنصة<input className={input} required value={platformForm.name} onChange={e => setPlatformForm({ ...platformForm, name: e.target.value })} placeholder="Binance" /></label><label className="space-y-1 text-xs">رابط الشعار HTTPS<input className={input} value={platformForm.logoUrl} onChange={e => setPlatformForm({ ...platformForm, logoUrl: e.target.value })} dir="ltr" placeholder="https://..." /></label><div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={saving}><Plus className="h-4 w-4" />{editingPlatform ? "حفظ" : "إضافة المنصة"}</Button>{editingPlatform && <Button type="button" variant="outline" onClick={() => { setEditingPlatform(null); setPlatformForm({ name: "", logoUrl: "" }); }}>إلغاء</Button>}</div></form>
      <div className="grid gap-3 sm:grid-cols-2">{data.platforms.map(item => <article key={item.id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div className="flex items-center gap-3">{item.logoUrl ? <img src={item.logoUrl} alt="" className="h-9 w-9 rounded-lg object-contain" /> : <Globe className="h-8 w-8 text-slate-400" />}<div><p className="font-semibold">{item.name}</p><p className="text-xs text-slate-500">{item.isActive ? "نشطة" : "معطلة"}</p></div></div><div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => { setEditingPlatform(item.id); setPlatformForm({ name: item.name, logoUrl: item.logoUrl || "" }); }}>تعديل</Button><Button size="sm" variant="outline" onClick={() => void toggle("platform", item)}><Power className="h-3 w-3" />{item.isActive ? "تعطيل" : "تفعيل"}</Button></div></article>)}</div>
    </>}
    {tab === "currencies" && <>
      <form onSubmit={submitCurrency} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4"><h3 className="font-semibold sm:col-span-4">إضافة / تحديث عملة</h3><label className="space-y-1 text-xs">العملة<select className={input} required value={currencyForm.code} onChange={e => setCurrencyForm({ ...currencyForm, code: e.target.value })}>{["SAR", "AED", "KWD", "QAR", "BHD", "OMR", "USD", "USDT", "BTC", "ETH", "BNB"].map(code => <option key={code} value={code}>{code}</option>)}</select></label><label className="space-y-1 text-xs">الاسم<input className={input} required value={currencyForm.name} onChange={e => setCurrencyForm({ ...currencyForm, name: e.target.value })} /></label><label className="space-y-1 text-xs">الرمز الظاهر<input className={input} value={currencyForm.symbol} onChange={e => setCurrencyForm({ ...currencyForm, symbol: e.target.value })} /></label><label className="space-y-1 text-xs">الدقة<input className={input} type="number" min="0" max="12" value={currencyForm.decimals} onChange={e => setCurrencyForm({ ...currencyForm, decimals: e.target.value })} /></label><label className="space-y-1 text-xs sm:col-span-4">رابط شعار العملة HTTPS<input className={input} dir="ltr" value={currencyForm.logoUrl} onChange={e => setCurrencyForm({ ...currencyForm, logoUrl: e.target.value })} placeholder="https://..." /></label><div className="sm:col-span-4"><Button type="submit" disabled={saving}><Plus className="h-4 w-4" />حفظ العملة</Button></div></form>
      <div className="grid gap-2 sm:grid-cols-2">{data.currencies.map(item => <div key={item.code} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div className="flex items-center gap-3">{item.logoUrl ? <img src={item.logoUrl} alt="" className="h-9 w-9 rounded-lg object-contain" /> : <div className="h-9 w-9 rounded-lg bg-slate-100" />}<div><p className="font-bold">{item.code} — {item.name}</p><p className="text-xs text-slate-500">{item.symbol} · {item.decimals} منازل عشرية</p></div></div><Button size="sm" variant="outline" onClick={() => void toggle("currency", item)}><Power className="h-3 w-3" />{item.isActive ? "تعطيل" : "تفعيل"}</Button></div>)}</div>
    </>}
  </section>;
}
