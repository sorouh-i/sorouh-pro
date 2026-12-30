"use client";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  User, Palette, Users as UsersIcon, CreditCard, Bell, Shield, Check, X,
  Camera, Mail, Phone, Briefcase, Globe, Clock, ShieldCheck, Monitor, Download, AlertCircle, EyeOff,
  MapPin, BadgeCheck, Paintbrush, TrendingUp, Database, HelpCircle, Settings2, Sun, Moon, Smartphone,
  Upload, RefreshCcw, Wrench, LogOut, Lock, ChevronLeft, Info, FileText, CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalStore } from "@/lib/local-store";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/lib/preferences-context";
import { PermissionsManager } from "@/components/app/PermissionsManager";

// ═══════════ Types ═══════════
type Settings = {
  name: string;
  email: string;
  brandName: string;
  primaryColor: string;
  twoFA: boolean;
  notifications: { newRequest: boolean; newInvestor: boolean; weeklyReminder: boolean; };
  plan: "Starter" | "Growth" | "Scale" | "Enterprise";
  phone: string;
  jobTitle: string;
  timezone: string;
  language: "ar" | "en";
  bio: string;
  coverUrl?: string;
  theme: "light" | "dark" | "system";
  textSize: "small" | "medium" | "large";
  animations: boolean;
  autoSync: boolean;
  dataSaver: boolean;
  developerMode: boolean;
  appLock: boolean;
};

const defaultSettings: Settings = {
  name: "مدير النظام",
  email: "",
  brandName: "InvestorDesk",
  primaryColor: "#0b8f70",
  twoFA: false,
  notifications: { newRequest: true, newInvestor: true, weeklyReminder: false },
  plan: "Growth",
  phone: "",
  jobTitle: "",
  timezone: "Asia/Riyadh",
  language: "ar",
  // ✅ إزالة علم السعودية
  bio: "",
  theme: "light",
  textSize: "medium",
  animations: true,
  autoSync: true,
  dataSaver: false,
  developerMode: false,
  appLock: false,
};

const colors = ["#0b8f70", "#2563EB", "#059669", "#7C3AED", "#DC2626", "#EA580C"];

// ═══════════ iOS Components ═══════════

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full transition-colors duration-300 focus:outline-none",
        checked ? "bg-success" : "bg-surface-muted dark:bg-surface-raised"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-[27px] w-[27px] transform rounded-full bg-white shadow-md ring-0 transition duration-300 ease-in-out",
          checked ? "translate-x-[22px] rtl:-translate-x-[22px]" : "translate-x-[2px] rtl:-translate-x-[2px]"
        )}
      />
    </button>
  );
}

function Segmented({ options, value, onChange }: { options: { label: string; value: string; icon?: any }[]; value: string; onChange: (v: any) => void }) {
  return (
    <div className="flex w-full rounded-lg bg-slate-100 dark:bg-surface-panel p-0.5 border border-slate-200 dark:border-slate-700">
      {options.map((opt) => {
        const active = value === opt.value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all duration-200",
              active
                ? "bg-white dark:bg-surface-raised text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function SettingsRow({ icon: Icon, color, title, sub, value, onClick, chevron, isLast, right }: any) {
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => { if (onClick && event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onClick(); } }}
      className={cn(
        "relative flex items-center gap-3 px-4 py-2.5 min-h-[44px]",
        onClick && "cursor-pointer hover:bg-slate-50 dark:hover:bg-surface-muted active:bg-slate-100 dark:active:bg-surface-raised transition-colors",
        !isLast && "border-b border-slate-100 dark:border-line"
      )}
    >
      {Icon && (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md" style={{ backgroundColor: color }}>
          <Icon className="h-4 w-4 text-white" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{title}</p>
        {sub && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{sub}</p>}
      </div>
      {right ? right : value ? <span className="text-sm text-slate-500 dark:text-slate-400 shrink-0">{value}</span> : null}
      {chevron && <ChevronLeft className="h-4 w-4 text-slate-400 shrink-0" />}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, setTheme, textSize, setTextSize, animations, setAnimations, brandName, setBrandName, accentColor, setAccentColor, notifications, setNotification, appLock, setAppLock, autoSync, setAutoSync, dataSaver, setDataSaver, developerMode, setDeveloperMode } = usePreferences();
  const { data: settings, save: saveSettings } = useLocalStore<Settings>("demo_settings", defaultSettings);

  const searchParams = useSearchParams();
  const initialSection = searchParams.get("section");

  const [activeSection, setActiveSection] = useState<string | null>(initialSection);
  const [toast, setToast] = useState<string | null>(null);

  const [draftName, setDraftName] = useState(settings.name);
  const [draftEmail, setDraftEmail] = useState(settings.email);
  const [draftBrand, setDraftBrand] = useState(settings.brandName);
  const [draftColor, setDraftColor] = useState(settings.primaryColor);
  const [draftBio, setDraftBio] = useState(settings.bio);

  const [pwOpen, setPwOpen] = useState(false);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");

  const [avatar, setAvatar] = useState<string | null>(null);
  const [coverSrc, setCoverSrc] = useState<string | null>(null);
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [hideOnline, setHideOnline] = useState(false);
  const [helpSubject, setHelpSubject] = useState("استفسار من لوحة الإدارة");
  const [helpMessage, setHelpMessage] = useState("");
  const [helpSending, setHelpSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/portal/profile", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.investor) throw new Error(data.error || "تعذر تحميل الملف الشخصي");
        const profile = data.investor;
        setDraftName(profile.name || "");
        setDraftEmail(profile.email || "");
        setDraftBio(profile.bio || "");
        setTwoFAEnabled(profile.twoFAEnabled === true);
        setHideOnline(profile.hideOnline === true);
        setAvatar(profile.avatar || null);
        setCoverSrc(profile.coverImage || null);
        saveSettings({ ...defaultSettings, ...settings, name: profile.name || "", email: profile.email || "", phone: profile.phone || "", bio: profile.bio || "", jobTitle: profile.jobTitle || settings.jobTitle });
      })
      .catch((error) => console.error("[settings] Profile load failed:", error));
  // Load once; presentation settings continue to be managed locally.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => setDraftName(settings.name), [settings.name]);
  useEffect(() => setDraftEmail(settings.email), [settings.email]);
  useEffect(() => setDraftBrand(brandName), [brandName]);
  useEffect(() => setDraftColor(accentColor), [accentColor]);
  useEffect(() => setDraftBio(settings.bio), [settings.bio]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    const onPreferenceError = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      if (message) flash(message);
    };
    window.addEventListener("investordesk:preferences-error", onPreferenceError);
    return () => window.removeEventListener("investordesk:preferences-error", onPreferenceError);
  }, []);

  const securityScore = twoFAEnabled ? 90 : 60;

  async function saveProfile() {
    if (!draftName.trim()) return flash("الاسم مطلوب");
    try {
      const response = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draftName.trim(), phone: settings.phone, bio: draftBio, jobTitle: settings.jobTitle }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "تعذر حفظ الملف الشخصي");
      saveSettings({ ...settings, name: draftName.trim(), email: draftEmail, bio: draftBio });
      flash("تم حفظ الملف الشخصي على الخادم");
    } catch (error) {
      flash(error instanceof Error ? error.message : "تعذر حفظ الملف الشخصي");
    }
  }

  async function handleToggleHideOnline(value: boolean) {
    try {
      const response = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hideOnline: value }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "تعذر حفظ إعداد الخصوصية");
      setHideOnline(value);
      flash("تم حفظ إعداد الخصوصية");
    } catch (error) {
      flash(error instanceof Error ? error.message : "تعذر حفظ إعداد الخصوصية");
    }
  }

  function saveBranding() {
    if (!draftBrand.trim()) return flash("اسم المنصة مطلوب");
    setBrandName(draftBrand.trim());
    setAccentColor(draftColor);
    saveSettings({ ...settings, brandName: draftBrand.trim(), primaryColor: draftColor });
    flash("تم حفظ العلامة التجارية على حسابك");
  }



  const SECTIONS = [
    { id: 'account', icon: User, color: 'rgb(var(--category-blue))', title: 'الحساب والملف الشخصي', sub: 'المعلومات، النبذة' },
    { id: 'appearance', icon: Paintbrush, color: 'rgb(var(--category-purple))', title: 'المظهر والواجهة', sub: 'الثيم، حجم النص' },
    { id: 'notifications', icon: Bell, color: 'rgb(var(--category-red))', title: 'الإشعارات', sub: 'تفضيلات التنبيه المحفوظة لحسابك' },
    { id: 'security', icon: Shield, color: 'rgb(var(--category-green))', title: 'الخصوصية والأمان', sub: '2FA، قفل التطبيق' },
    { id: 'data', icon: Database, color: 'rgb(var(--category-orange))', title: 'البيانات والتخزين', sub: 'تفضيلات محلية للواجهة' },
    { id: 'branding', icon: Palette, color: 'rgb(var(--category-cyan))', title: 'العلامة التجارية', sub: 'تخصيص محلي لهذا المتصفح' },
    { id: 'team', icon: UsersIcon, color: 'rgb(var(--category-indigo))', title: 'الفريق والصلاحيات', sub: 'حالة إدارة العضويات' },
    { id: 'billing', icon: CreditCard, color: 'rgb(var(--category-pink))', title: 'الاشتراك والباقات', sub: 'حالة الفوترة' },
    { id: 'help', icon: HelpCircle, color: 'rgb(var(--category-neutral))', title: 'المساعدة والدعم', sub: 'الأسئلة، التواصل' },
    { id: 'advanced', icon: Settings2, color: 'rgb(var(--category-neutral))', title: 'خيارات متقدمة', sub: 'وضع المطور، إعادة الضبط' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-24">
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-xl bg-slate-900 dark:bg-white px-5 py-3 text-sm font-bold text-white dark:text-slate-900 shadow-xl flex items-center gap-2 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 dark:text-emerald-600" />
          {toast}
        </div>
      )}

      {!activeSection && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden mb-6">
          <div
            className="h-32 sm:h-48 relative bg-gradient-to-l from-blue-900 via-blue-700 to-blue-500 bg-cover bg-center"
            style={coverSrc ? { backgroundImage: `url(${coverSrc})` } : {}}
          >
            <div className="absolute inset-0 bg-black/10"></div>
            <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                const reader = new FileReader();
                reader.onloadend = async () => {
                  try {
                    const dataUrl = reader.result as string;
                    if (!/^data:image\/(png|jpeg|webp);base64,/.test(dataUrl) || dataUrl.length > 980 * 1024) {
                      flash("اختر صورة PNG أو JPEG أو WebP لا يتجاوز حجمها 700KB");
                      return;
                    }
                    const response = await fetch("/api/portal/cover", {
                      method: "POST", headers: { "Content-Type": "application/json" },
                      cache: "no-store", body: JSON.stringify({ coverImage: dataUrl }),
                    });
                    const result = await response.json().catch(() => ({}));
                    if (!response.ok || result.ok !== true) throw new Error(result.error || "تعذر حفظ صورة الغلاف");
                    setCoverSrc(dataUrl);
                    window.dispatchEvent(new Event("coverUpdated"));
                    flash("تم حفظ صورة الغلاف على الحساب");
                  } catch (error) {
                    flash(error instanceof Error ? error.message : "تعذر حفظ صورة الغلاف");
                  }
                };
                reader.readAsDataURL(f);
              }
            }} />
            <button onClick={() => coverInputRef.current?.click()} className="absolute bottom-3 left-3 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2">
              <Camera className="h-4 w-4" /> تعديل الغلاف
            </button>
          </div>
          <div className="px-4 sm:px-8 pb-6">
            <div className="flex items-start gap-4 mb-4 relative">
              <div className="relative group cursor-pointer shrink-0 -mt-12 sm:-mt-16 z-10" onClick={() => fileInputRef.current?.click()}>
                <div className="h-24 w-24 sm:h-32 sm:w-32 rounded-full border-4 border-white dark:border-slate-900 shadow-xl overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
                  {avatar ? (
                    <img src={avatar} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-500 to-blue-700 text-3xl font-extrabold text-white">
                      {settings.name?.[0] || "م"}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <Camera className="h-8 w-8 text-white" />
                  </div>
                </div>
                <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 500 * 1024) {
                    flash("اختر صورة PNG أو JPEG أو WebP لا يتجاوز حجمها 500KB");
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = async () => {
                    try {
                      const dataUrl = reader.result as string;
                      const response = await fetch("/api/portal/avatar", {
                        method: "POST", headers: { "Content-Type": "application/json" },
                        cache: "no-store", body: JSON.stringify({ avatar: dataUrl }),
                      });
                      const result = await response.json().catch(() => ({}));
                      if (!response.ok || result.ok !== true) throw new Error(result.error || "تعذر حفظ الصورة");
                      setAvatar(dataUrl);
                      window.dispatchEvent(new Event("avatarUpdated"));
                      flash("تم حفظ صورة المدير على الحساب");
                    } catch (error) {
                      flash(error instanceof Error ? error.message : "تعذر حفظ الصورة");
                    }
                  };
                  reader.onerror = () => flash("تعذرت قراءة ملف الصورة");
                  reader.readAsDataURL(f);
                }} />
                <div className="absolute bottom-1 right-1 bg-white dark:bg-slate-900 rounded-full p-1 shadow-sm">
                  <BadgeCheck className="h-5 w-5 text-blue-500 fill-blue-50 dark:fill-slate-800" />
                </div>
              </div>
              <div className="flex-1 min-w-0 pt-2 sm:pt-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-white truncate">{settings.name}</h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> مدير النظام
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-1 truncate" dir="ltr">{settings.email}</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">{settings.bio}</p>
            <div className="mt-2 flex flex-col sm:flex-row items-center justify-between bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="h-10 w-10 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm shrink-0">
                  <Shield className="h-5 w-5 text-blue-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">درجة الأمان {securityScore}%</p>
                  <div className="w-full max-w-[200px] h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${securityScore}%` }} />
                  </div>
                </div>
              </div>
              <Button variant="outline" onClick={() => setActiveSection("security")} className="w-full sm:w-auto text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border-0">رفع المستوى</Button>
            </div>
          </div>
        </div>
      )}

      {!activeSection && (
        <div className="bg-white dark:bg-surface-panel rounded-2xl border border-slate-200 dark:border-line shadow-sm overflow-hidden">
          {SECTIONS.map((s, i) => (
            <SettingsRow
              key={s.id}
              icon={s.icon}
              color={s.color}
              title={s.title}
              sub={s.sub}
              onClick={() => setActiveSection(s.id)}
              chevron
              isLast={i === SECTIONS.length - 1}
            />
          ))}
        </div>
      )}

      {activeSection && (
        <div className="space-y-6 animate-in slide-in-from-left-4 fade-in duration-300">
          <button onClick={() => setActiveSection(null)} className="flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-blue-700 transition">
            <ChevronLeft className="h-4 w-4 rotate-180" /> العودة للإعدادات
          </button>

          {activeSection === "account" && (
            <div className="bg-white dark:bg-surface-panel rounded-2xl border border-slate-200 dark:border-line overflow-hidden shadow-sm">
              <div className="p-5 space-y-5">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">الاسم الكامل *</label>
                  <div className="relative mt-1">
                    <User className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="text" value={draftName} onChange={(e) => setDraftName(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-4 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-surface-muted dark:text-white" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">البريد الإلكتروني *</label>
                  <div className="relative mt-1">
                    <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="email" value={draftEmail} readOnly title="البريد مرتبط بنظام المصادقة ولا يمكن تغييره من هذه الشاشة" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-4 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-surface-muted dark:text-white" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">رقم الجوال</label>
                  <div className="relative mt-1">
                    <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="tel" value={settings.phone} onChange={(e) => saveSettings({ ...settings, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-4 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-surface-muted dark:text-white" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">نبذة شخصية</label>
                  <textarea rows={3} value={draftBio} onChange={(e) => setDraftBio(e.target.value)} maxLength={200} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-surface-muted dark:text-white resize-none" />
                  <p className="mt-1 text-[11px] text-slate-400 text-left">{draftBio.length}/200</p>
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-line">
                  <Button onClick={saveProfile} className="bg-brand-600 text-white hover:bg-brand-700">حفظ التغييرات</Button>
                </div>
              </div>
            </div>
          )}

          {activeSection === "appearance" && (
            <div className="bg-white dark:bg-surface-panel rounded-2xl border border-slate-200 dark:border-line overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-100 dark:border-line">
                <p className="text-sm font-bold text-slate-900 dark:text-white mb-3">الثيم</p>
                <Segmented
                  options={[
                    { label: "ساطع", value: "light", icon: Sun },
                    { label: "داكن", value: "dark", icon: Moon },
                    { label: "النظام", value: "system", icon: Smartphone },
                  ]}
                  value={theme}
                  onChange={(v) => setTheme(v)}
                />
              </div>
              <div className="p-4 border-b border-slate-100 dark:border-line">
                <p className="text-sm font-bold text-slate-900 dark:text-white mb-3">حجم النص</p>
                <Segmented
                  options={[
                    { label: "صغير", value: "small" },
                    { label: "متوسط", value: "medium" },
                    { label: "كبير", value: "large" },
                  ]}
                  value={textSize}
                  onChange={(v) => setTextSize(v)}
                />
              </div>
              <SettingsRow
                icon={Smartphone}
                color="rgb(var(--category-purple))"
                title="مؤثرات الواجهة"
                sub="رسوم متحركة وانتقالات"
                right={<Toggle checked={animations} onChange={setAnimations} />}
                isLast
              />
            </div>
          )}

          {activeSection === "notifications" && (
            <div className="bg-white dark:bg-surface-panel rounded-2xl border border-slate-200 dark:border-line overflow-hidden shadow-sm p-4">
              <SettingsRow
                icon={Bell}
                color="rgb(var(--category-red))"
                title="إشعارات الطلبات"
                sub="يُحفظ لحسابك ويُطبّق على الإشعارات داخل المنصة"
                right={<Toggle checked={notifications.newRequest} onChange={(v) => setNotification("newRequest", v)} />}
              />
              <SettingsRow
                icon={UsersIcon}
                color="rgb(var(--category-orange))"
                title="إشعارات المستثمرين"
                sub="يُحفظ لحسابك ويُطبّق على الإشعارات داخل المنصة"
                right={<Toggle checked={notifications.newInvestor} onChange={(v) => setNotification("newInvestor", v)} />}
              />
              <SettingsRow
                icon={Clock}
                color="rgb(var(--category-cyan))"
                title="تذكير أسبوعي"
                sub="ملخص داخل المنصة كل أسبوع؛ يتطلب تفعيل Cron في Vercel"
                right={<Toggle checked={notifications.weeklyReminder} onChange={(v) => setNotification("weeklyReminder", v)} />}
              />
              <SettingsRow icon={TrendingUp} color="rgb(var(--category-green))" title="التنبيهات المالية" sub="الإيداعات والسحوبات والأرباح" right={<Toggle checked={notifications.financial} onChange={(v) => setNotification("financial", v)} />} />
              <SettingsRow icon={Shield} color="rgb(var(--category-orange))" title="تنبيهات الأمان" sub="التحقق من الهوية وأحداث الأمان" right={<Toggle checked={notifications.security} onChange={(v) => setNotification("security", v)} />} />
              <SettingsRow icon={FileText} color="rgb(var(--category-blue))" title="تنبيهات المستندات" sub="المستندات والوثائق الجديدة" right={<Toggle checked={notifications.document} onChange={(v) => setNotification("document", v)} />} />
              <SettingsRow icon={Bell} color="rgb(var(--category-neutral))" title="تنبيهات النظام والرسائل" sub="رسائل الدعم وتحديثات النظام" right={<Toggle checked={notifications.system} onChange={(v) => setNotification("system", v)} />} isLast />
            </div>
          )}

          {activeSection === "security" && (
            <div className="bg-white dark:bg-surface-panel rounded-2xl border border-slate-200 dark:border-line overflow-hidden shadow-sm p-4">
              <SettingsRow icon={EyeOff} color="rgb(var(--category-neutral))" title="إخفاء حالة الاتصال" sub={hideOnline ? "حالتك مخفية عن الآخرين" : "حالتك ظاهرة في الدردشة"} right={<Toggle checked={hideOnline} onChange={handleToggleHideOnline} />} />
              <SettingsRow
                icon={Lock}
                color="rgb(var(--category-blue))"
                title="قفل التطبيق"
                sub="تفضيل حساب محفوظ؛ لا يُعد بديلاً عن المصادقة الأمنية"
                right={<Toggle checked={appLock} onChange={setAppLock} />}
              />
              <SettingsRow
                icon={Lock}
                color="rgb(var(--category-red))"
                title="كلمة المرور"
                sub="تغيير كلمة المرور"
                onClick={() => setPwOpen(true)}
                chevron
                isLast
              />
            </div>
          )}

          {activeSection === "data" && (
            <div className="bg-white dark:bg-surface-panel rounded-2xl border border-slate-200 dark:border-line overflow-hidden shadow-sm p-4">
              <SettingsRow
                icon={RefreshCcw}
                color="rgb(var(--category-green))"
                title="المزامنة التلقائية"
                sub="تفضيل حساب يؤثر في دورية تحديث البيانات المعروضة"
                right={<Toggle checked={autoSync} onChange={setAutoSync} />}
              />
              <SettingsRow
                icon={Database}
                color="rgb(var(--category-orange))"
                title="توفير البيانات"
                sub="تفضيل حساب محفوظ"
                right={<Toggle checked={dataSaver} onChange={setDataSaver} />}
                isLast
              />
            </div>
          )}

          {activeSection === "branding" && (
            <div className="bg-white dark:bg-surface-panel rounded-2xl border border-slate-200 dark:border-line overflow-hidden shadow-sm p-5 space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">اسم المنصة</label>
                <input type="text" value={draftBrand} onChange={(e) => setDraftBrand(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-surface-muted dark:text-white" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">اللون الأساسي</label>
                <div className="mt-2 flex gap-3">
                  {colors.map((c) => (
                    <button key={c} onClick={() => setDraftColor(c)} className={cn("h-12 w-12 rounded-xl border-2 transition flex items-center justify-center", draftColor === c ? "border-slate-900 dark:border-white scale-110 shadow-md" : "border-transparent hover:scale-105")} style={{ backgroundColor: c }}>
                      {draftColor === c && <Check className="h-5 w-5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl p-4 text-sm text-white shadow-sm" style={{ backgroundColor: draftColor }}>معاينة — هذا هو لون أزرارك الأساسي</div>
              <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-line">
                <Button onClick={saveBranding} className="bg-brand-600 text-white hover:bg-brand-700">حفظ التغييرات</Button>
              </div>
            </div>
          )}

          {activeSection === "team" && <PermissionsManager />}

          {activeSection === "billing" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              <h2 className="font-bold">الفوترة والاشتراكات غير مرتبطة بمزود دفع</h2>
              <p className="mt-2 leading-6">الباقات المعروضة سابقاً كانت خيارات محلية تجريبية ولا تنشئ اشتراكاً أو فاتورة. لن نعرض اختيار باقة على أنه عملية شراء حتى يتم ربط مزود الدفع ونظام الفوترة والتحقق منهما.</p>
            </div>
          )}

          {activeSection === "help" && (
            <form className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-surface-panel" onSubmit={async (event) => {
              event.preventDefault();
              if (!helpMessage.trim()) return flash("اكتب رسالتك أولاً");
              setHelpSending(true);
              try {
                const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject: helpSubject, message: helpMessage }) });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.error || "تعذر إرسال الرسالة");
                setHelpMessage("");
                flash("تم إرسال رسالتك إلى صندوق رسائل الإدارة");
              } catch (error) {
                flash(error instanceof Error ? error.message : "تعذر إرسال الرسالة");
              } finally { setHelpSending(false); }
            }}>
              <h2 className="font-bold text-slate-900 dark:text-white">الدعم والملاحظات</h2>
              <p className="mt-1 text-xs text-slate-500">ستُحفظ رسالتك في صندوق الرسائل الداخلي للإدارة.</p>
              <label className="mt-4 block text-sm font-medium">الموضوع<input value={helpSubject} onChange={(e) => setHelpSubject(e.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border px-3 py-2 dark:bg-slate-900" /></label>
              <label className="mt-3 block text-sm font-medium">الرسالة<textarea value={helpMessage} onChange={(e) => setHelpMessage(e.target.value)} maxLength={3000} rows={5} required className="mt-1 w-full rounded-lg border px-3 py-2 dark:bg-slate-900" /></label>
              <div className="mt-4 flex justify-end"><Button type="submit" disabled={helpSending || !helpMessage.trim()}>{helpSending ? "جارٍ الإرسال..." : "إرسال الرسالة"}</Button></div>
            </form>
          )}

          {activeSection === "advanced" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-surface-panel">
                <SettingsRow icon={Settings2} color="rgb(var(--category-neutral))" title="وضع المطور" sub="تفضيل حساب محفوظ" right={<Toggle checked={developerMode} onChange={setDeveloperMode} />} isLast />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-surface-panel">
                <SettingsRow icon={Download} color="rgb(var(--category-orange))" title="تصدير إعدادات هذا المتصفح" sub="تنزيل نسخة JSON من التفضيلات المحلية" onClick={() => {
                  const blob = new Blob([JSON.stringify({ settings, preferences: { theme, textSize, animations, brandName, accentColor, notifications, appLock, autoSync, dataSaver, developerMode }, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const anchor = document.createElement("a");
                  anchor.href = url; anchor.download = `investordesk-settings-${new Date().toISOString().slice(0, 10)}.json`; anchor.click();
                  URL.revokeObjectURL(url);
                  flash("تم تنزيل إعدادات هذا المتصفح");
                }} chevron />
                <SettingsRow icon={Upload} color="rgb(var(--category-orange))" title="استيراد الإعدادات" sub="غير متاح حتى إضافة تحقق من ملف الاستيراد" right={<span className="text-xs text-slate-400">غير متاح</span>} isLast />
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-bold">إصلاح بيانات النظام غير متاح من هذه الشاشة</p>
                <p className="mt-1">لا تُجرى تغييرات على الأرصدة أو الطلبات آلياً. يلزم تدقيق قاعدة البيانات وسجل الحركات قبل أي إصلاح.</p>
              </div>
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                <SettingsRow icon={LogOut} color="rgb(var(--category-red))" title="إعادة ضبط تفضيلات الحساب" sub="يعيد تفضيلات العرض والتنبيهات فقط دون المساس بالبيانات" onClick={() => {
                  if (!confirm("إعادة ضبط تفضيلات حسابك؟ لن تتأثر الأرصدة أو الطلبات أو المستندات.")) return;
                  saveSettings(defaultSettings); setTheme("light"); setTextSize("medium"); setAnimations(true);
                  setBrandName("InvestorDesk"); setAccentColor("#0b8f70"); setAppLock(false); setAutoSync(true);
                  setDataSaver(false); setDeveloperMode(false);
                  setNotification("newRequest", true); setNotification("newInvestor", true); setNotification("weeklyReminder", false);
                  setNotification("financial", true); setNotification("security", true); setNotification("document", true); setNotification("system", true);
                  setDraftName(defaultSettings.name); setDraftEmail(defaultSettings.email); setDraftBio(defaultSettings.bio);
                  flash("تمت إعادة ضبط تفضيلات الحساب");
                }} chevron isLast />
              </div>
            </div>
          )}

        </div>
      )}

      {pwOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-surface-panel p-6 shadow-xl border border-slate-200 dark:border-line">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">تغيير كلمة المرور</h2>
              <button onClick={() => setPwOpen(false)} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-surface-muted"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">كلمة المرور الحالية</label>
                <input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-line bg-slate-50 dark:bg-surface-muted px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">كلمة المرور الجديدة</label>
                <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-line bg-slate-50 dark:bg-surface-muted px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setPwOpen(false)}>إلغاء</Button>
              <Button
              onClick={async () => {
                if (!oldPw || newPw.length < 6) {
                  flash("كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل");
                  return;
                }
                try {
                  const res = await fetch("/api/auth/password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ currentPassword: oldPw, newPassword: newPw }),
                  });
                  const data = await res.json().catch(() => ({}));
                  if (res.ok) {
                    flash("تم تغيير كلمة المرور بنجاح");
                    setPwOpen(false);
                    setOldPw("");
                    setNewPw("");
                  } else {
                    flash(data.error || "فشل تغيير كلمة المرور");
                  }
                } catch {
                  flash("خطأ في الاتصال بالخادم");
                }
              }}
            >
              تغيير
            </Button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}