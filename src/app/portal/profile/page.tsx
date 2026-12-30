"use client";

import "@/lib/sync-bus";

import { VerifiedBadge } from "@/components/ui/verified-badge";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  User, Camera, Mail, Phone, Shield, Smartphone, Lock, ShieldCheck, EyeOff,
  CreditCard, CheckCircle2, Loader2, Plus, Trash2, Globe, X, AlertCircle,
  FileText, Upload, Download, Star, Copy, Check, Coins, Monitor,
  ChevronLeft, Sun, Moon, Paintbrush, HelpCircle, Settings2, LogOut,
  Laptop, Tablet, Wifi, Image as ImageIcon, ChevronDown, Send, MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CURRENCIES, CurrencyCode } from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";
import { useLiveData } from "@/lib/use-live-data";
import { usePreferences } from "@/lib/preferences-context";
import { InstallAppButton } from "@/components/ui/install-app-button";
import { cn } from "@/lib/utils";

/* ===================== helpers ===================== */

function getDeviceInfo(ua: string, isAr: boolean) {
  if (!ua)
    return {
      name: isAr ? "جهاز غير معروف" : "Unknown device",
      browser: "",
      icon: Monitor,
    };
  const lower = ua.toLowerCase();
  let name = isAr ? "جهاز" : "Device";
  let icon = Monitor;

  if (/iphone/.test(lower)) { name = "iPhone"; icon = Smartphone; }
  else if (/ipad/.test(lower)) { name = "iPad"; icon = Tablet; }
  else if (/android/.test(lower)) { name = "Android"; icon = Smartphone; }
  else if (/macintosh|mac os x/.test(lower)) { name = "Mac"; icon = Laptop; }
  else if (/windows/.test(lower)) { name = "Windows"; icon = Monitor; }
  else if (/linux/.test(lower)) { name = "Linux"; icon = Monitor; }

  let browser = "";
  if (/edg\//.test(lower)) browser = "Edge";
  else if (/chrome\/|crios\//.test(lower)) browser = "Chrome";
  else if (/firefox|fxios/.test(lower)) browser = "Firefox";
  else if (/safari/.test(lower)) browser = "Safari";
  else if (/opera|opr\//.test(lower)) browser = "Opera";

  return { name, browser, icon };
}

function Toggle({
  checked,
  onChange,
  disabled,
  labelOn,
  labelOff,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  labelOn?: string;
  labelOff?: string;
}) {
  return (
    <button
      type="button"
      dir="ltr"
      role="switch"
      aria-checked={checked}
      aria-label={checked ? labelOn : labelOff}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      style={{
        backgroundColor: checked ? "#10b981" : "#cbd5e1",
        borderColor: checked ? "#10b981" : "#cbd5e1",
        opacity: disabled ? 0.4 : 1,
      }}
      className={cn(
        "relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full border-2 p-[2px] transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
        disabled && "cursor-not-allowed"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ease-in-out",
          checked ? "translate-x-[20px]" : "translate-x-0"
        )}
      >
        {checked ? (
          <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} />
        ) : (
          <X className="h-3.5 w-3.5 text-slate-400" strokeWidth={3} />
        )}
      </span>
    </button>
  );
}
function Segmented({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: string; icon?: any }[];
  value: string;
  onChange: (v: any) => void;
}) {
  return (
    <div className="flex w-full rounded-lg bg-seg p-0.5 border border-line">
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
                ? "bg-seg-active text-ink shadow-sm"
                : "text-ink-tertiary hover:text-ink-secondary"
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

function SettingsRow({
  icon: Icon,
  color,
  title,
  sub,
  value,
  onClick,
  chevron,
  isLast,
  right,
}: any) {
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (
          onClick &&
          event.target === event.currentTarget &&
          (event.key === "Enter" || event.key === " ")
        ) {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "relative flex items-center gap-3 px-4 py-2.5 min-h-[44px]",
        onClick &&
          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 hover:bg-surface-muted/50 active:bg-surface-muted/70 transition-colors",
        !isLast && "border-b border-line/40"
      )}
    >
      {Icon && (
        <div
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: color }}
        >
          <Icon className="h-4 w-4 text-on-brand" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-ink truncate">
          {title}
        </p>
        {sub && (
          <p className="text-[11px] text-ink-tertiary mt-0.5">
            {sub}
          </p>
        )}
      </div>
      {right ? (
        right
      ) : value ? (
        <span className="text-sm text-ink-tertiary shrink-0">
          {value}
        </span>
      ) : null}
      {chevron && (
        <ChevronLeft className="h-4 w-4 text-ink-tertiary shrink-0 rotate-180 rtl:rotate-0" />
      )}
    </div>
  );
}

/* شعار صروح الاحتياطي للصورة الرمزية */
function SorouhAvatarFallback({ isAr }: { isAr: boolean }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-surface p-2">
      <div className="flex items-end gap-[2px]">
        <span className="block h-2 w-1 rounded-sm bg-brand-400" />
        <span className="block h-3 w-1 rounded-sm bg-brand-400" />
        <span className="block h-4 w-1 rounded-sm bg-brand-400" />
        <span className="block h-5 w-1 rounded-sm bg-brand-400" />
      </div>
      <p className="mt-1 text-[6px] font-black tracking-[0.2em] text-gold-400">
        SOROUH
      </p>
      <p className="text-[6px] font-bold text-gold-400">
        {isAr ? "صروح" : "Sorouh"}
      </p>
    </div>
  );
}

/* ===================== الصفحة ===================== */

export default function PortalProfile() {
  const { data, loading, reload } = useLiveData<any>("/api/portal/data", 15000);
  const { data: bankData, reload: reloadBanks } = useLiveData<any>(
    "/api/bank-accounts",
    60000
  );
  const { data: historyData, reload: reloadHistory } = useLiveData<any>(
    "/api/auth/login-history",
    120000
  );

  const {
    language,
    theme,
    setTheme,
    textSize,
    setTextSize,
    accentColor,
    setAccentColor,
    chatBackground,
    setChatBackground,
  } = usePreferences();

  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [draftName, setDraftName] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [draftBio, setDraftBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [addBank, setAddBank] = useState(false);
  const [newBank, setNewBank] = useState({
    bankName: "",
    iban: "",
    accountHolder: "",
    isDefault: false,
  });
  const [bankError, setBankError] = useState<string | null>(null);
  const [submittingBank, setSubmittingBank] = useState(false);

  const [pwModal, setPwModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  const [currentUA, setCurrentUA] = useState("");
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [endingSession, setEndingSession] = useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = useState(false);

  const [twoFAModal, setTwoFAModal] = useState(false);
  const [twoFADisableModal, setTwoFADisableModal] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [avatar, setAvatar] = useState<string | null>(null);
  const [coverSrc, setCoverSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [hideOnline, setHideOnline] = useState(false);
  const [faqModal, setFaqModal] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactModal, setContactModal] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSending, setFeedbackSending] = useState(false);

  const [chatBgModal, setChatBgModal] = useState(false);
  const [chatBgUploading, setChatBgUploading] = useState(false);
  const chatBgInputRef = useRef<HTMLInputElement>(null);

  const { currency, setCurrency, rates, lastUpdated } = useCurrency();

  const investor = data?.investor || {};
  const bankAccounts = bankData?.bankAccounts || [];
  const loginHistory = historyData?.history || [];
  const twoFAEnabled = investor.twoFAEnabled || false;
  const userAvatar = investor.avatar || avatar;

  /* فتح القسم المطلوب تلقائياً من الرابط (?section=...&add=1) */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const section = params.get("section");
    const allowed = [
      "info",
      "security",
      "accountVerification",
      "bank",
      "currency",
      "appearance",
      "help",
      "advanced",
    ];
    if (section && allowed.includes(section)) {
      setActiveSection(section);
    }
    if (section === "bank" && params.get("add") === "1") {
      setAddBank(true);
    }
  }, []);

  const currSymbol = (code: CurrencyCode) => {
    const s = CURRENCIES[code].symbol;
    return isAr ? s : s.replace(/ر\.?\s*س/g, "SAR");
  };

  const currName = (code: CurrencyCode) => {
    const n = CURRENCIES[code].name;
    if (isAr) return n;
    const map: Record<string, string> = {
      SAR: "Saudi Riyal",
      USD: "US Dollar",
      EUR: "Euro",
      AED: "UAE Dirham",
    };
    return map[code] || n;
  };

  useEffect(() => {
    if (typeof navigator !== "undefined") setCurrentUA(navigator.userAgent);
  }, []);

  useEffect(() => {
    setAvatar(typeof investor.avatar === "string" ? investor.avatar : null);
    setCoverSrc(
      typeof investor.coverImage === "string" ? investor.coverImage : null
    );
  }, [investor.avatar, investor.coverImage]);

  useEffect(() => {
    if (!currentUA || loginHistory.length === 0) return;
    const match = loginHistory.find((h: any) => h.userAgent === currentUA);
    setCurrentSessionId(match ? match.id : loginHistory[0].id);
  }, [currentUA, loginHistory]);

  useEffect(() => {
    if (investor.name) setDraftName(investor.name);
    if (investor.phone) setDraftPhone(investor.phone);
    if (investor.bio) setDraftBio(investor.bio);
    if (investor.hideOnline !== undefined) setHideOnline(!!investor.hideOnline);
  }, [investor.name, investor.phone, investor.bio, investor.hideOnline]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function saveProfile() {
    if (!draftName.trim())
      return flash(isAr ? "الاسم مطلوب" : "Name is required");
    setSavingProfile(true);
    try {
      const res = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draftName.trim(),
          phone: draftPhone.trim(),
          bio: draftBio.trim(),
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        flash(
          d.error ||
            (isAr ? "فشل حفظ الملف الشخصي" : "Failed to save profile")
        );
      } else {
        flash(isAr ? "تم حفظ التغييرات" : "Changes saved");
        reload();
      }
    } catch {
      flash(isAr ? "خطأ في الاتصال بالخادم" : "Server connection error");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword() {
    if (!currentPassword || newPassword.length < 6) {
      setPwError(
        isAr
          ? "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل"
          : "New password must be at least 6 characters"
      );
      return;
    }
    setPwLoading(true);
    setPwError(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        flash(
          isAr
            ? "تم تغيير كلمة المرور بنجاح"
            : "Password changed successfully"
        );
        setPwModal(false);
        setCurrentPassword("");
        setNewPassword("");
      } else {
        setPwError(
          data.error ||
            (isAr ? "فشل تغيير كلمة المرور" : "Failed to change password")
        );
      }
    } catch {
      setPwError(isAr ? "خطأ في الاتصال بالخادم" : "Server connection error");
    } finally {
      setPwLoading(false);
    }
  }

  async function handleEndSession(id: string) {
    if (
      !confirm(
        isAr
          ? "سيتم إنهاء هذه الجلسة على الجهاز الآخر. هل أنت متأكد؟"
          : "This session will be ended on the other device. Are you sure?"
      )
    )
      return;
    setEndingSession(id);
    try {
      const res = await fetch(`/api/auth/sessions/${id}`, { method: "DELETE" });
      if (res.ok) {
        flash(isAr ? "تم إنهاء الجلسة" : "Session ended");
        reloadHistory();
      } else {
        flash(isAr ? "فشل إنهاء الجلسة" : "Failed to end session");
      }
    } catch {
      flash(isAr ? "خطأ في الاتصال بالخادم" : "Server connection error");
    } finally {
      setEndingSession(null);
    }
  }

  async function handleRevokeOthers() {
    if (
      !confirm(
        isAr
          ? "سيتم إنهاء جميع الجلسات على الأجهزة الأخرى. ستبقى متصلاً من هذا الجهاز فقط. هل أنت متأكد؟"
          : "All sessions on other devices will be ended. You will stay connected only on this device. Are you sure?"
      )
    )
      return;
    setRevokingOthers(true);
    try {
      const res = await fetch("/api/auth/sessions/revoke-others", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentUserAgent: currentUA }),
      });
      if (res.ok) {
        const data = await res.json();
        flash(
          isAr
            ? `تم إنهاء ${data.removed || 0} جلسة`
            : `Ended ${data.removed || 0} session(s)`
        );
        reloadHistory();
      } else {
        flash(isAr ? "فشل إنهاء الجلسات" : "Failed to end sessions");
      }
    } catch {
      flash(isAr ? "خطأ في الاتصال بالخادم" : "Server connection error");
    } finally {
      setRevokingOthers(false);
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type))
      return flash(
        isAr
          ? "الصيغ المدعومة: PNG وJPEG وWebP فقط"
          : "Supported formats: PNG, JPEG, WebP only"
      );
    if (file.size > 700 * 1024)
      return flash(
        isAr
          ? "حجم صورة الغلاف يجب ألا يتجاوز 700KB"
          : "Cover image size must not exceed 700KB"
      );
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(
                new Error(isAr ? "تعذرت قراءة الصورة" : "Unable to read image")
              );
        reader.onerror = () =>
          reject(
            new Error(isAr ? "تعذرت قراءة الصورة" : "Unable to read image")
          );
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/portal/cover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ coverImage: dataUrl }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || result.ok !== true)
        throw new Error(
          result.error ||
            (isAr ? "فشل حفظ صورة الغلاف" : "Failed to save cover image")
        );
      setCoverSrc(dataUrl);
      window.dispatchEvent(new Event("coverUpdated"));
      flash(
        isAr
          ? "تم حفظ صورة الغلاف على الحساب"
          : "Cover image saved to account"
      );
      reload();
    } catch (error) {
      flash(
        error instanceof Error
          ? error.message
          : isAr
            ? "حدث خطأ أثناء رفع الغلاف"
            : "An error occurred while uploading the cover"
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type))
      return flash(
        isAr
          ? "الصيغ المدعومة: PNG وJPEG وWebP فقط"
          : "Supported formats: PNG, JPEG, WebP only"
      );
    if (file.size > 500 * 1024)
      return flash(
        isAr
          ? "حجم الصورة يجب ألا يتجاوز 500KB"
          : "Image size must not exceed 500KB"
      );
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(
                new Error(isAr ? "تعذرت قراءة الصورة" : "Unable to read image")
              );
        reader.onerror = () =>
          reject(
            new Error(isAr ? "تعذرت قراءة الصورة" : "Unable to read image")
          );
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/portal/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ avatar: dataUrl }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || result.ok !== true)
        throw new Error(
          result.error ||
            (isAr ? "فشل حفظ الصورة" : "Failed to save image")
        );
      setAvatar(dataUrl);
      window.dispatchEvent(new Event("avatarUpdated"));
      flash(
        isAr
          ? "تم حفظ صورة الملف الشخصي على الحساب"
          : "Profile picture saved to account"
      );
      reload();
    } catch (error) {
      flash(
        error instanceof Error
          ? error.message
          : isAr
            ? "حدث خطأ أثناء الرفع"
            : "An error occurred while uploading"
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleChatBgUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return flash(isAr ? "يرجى اختيار صورة" : "Please select an image");
    setChatBgUploading(true);
    try {
      const reader = new FileReader();
      const dataUrl: string = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("read failed"));
        reader.readAsDataURL(file);
      });
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("image load failed"));
      });
      const maxW = 800;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        flash(isAr ? "فشل معالجة الصورة" : "Failed to process image");
        setChatBgUploading(false);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let quality = 0.85;
      let compressed = canvas.toDataURL("image/jpeg", quality);
      while (compressed.length > 200 * 1024 && quality > 0.3) {
        quality -= 0.1;
        compressed = canvas.toDataURL("image/jpeg", quality);
      }
      if (compressed.length > 200 * 1024) {
        flash(
          isAr
            ? "الصورة كبيرة جداً حتى بعد الضغط (الحد 200KB)"
            : "Image is too large even after compression (limit 200KB)"
        );
        setChatBgUploading(false);
        return;
      }
      setChatBackground(compressed);
      setChatBgModal(false);
      flash(isAr ? "تم تعيين خلفية الدردشة" : "Chat background set");
    } catch {
      flash(isAr ? "فشل رفع الصورة" : "Failed to upload image");
    } finally {
      setChatBgUploading(false);
    }
  }

  function handleRemoveChatBg() {
    setChatBackground(null);
    setChatBgModal(false);
    flash(isAr ? "تم إزالة خلفية الدردشة" : "Chat background removed");
  }

  async function addBankAccount() {
    setBankError(null);
    if (
      !newBank.bankName.trim() ||
      !newBank.iban.trim() ||
      !newBank.accountHolder.trim()
    ) {
      setBankError(isAr ? "جميع الحقول مطلوبة" : "All fields are required");
      return;
    }
    setSubmittingBank(true);
    const res = await fetch("/api/bank-accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newBank),
    });
    const d = await res.json();
    setSubmittingBank(false);
    if (!res.ok) {
      setBankError(d.error || (isAr ? "فشل الإضافة" : "Failed to add"));
      return;
    }
    setAddBank(false);
    setNewBank({
      bankName: "",
      iban: "",
      accountHolder: "",
      isDefault: false,
    });
    flash(isAr ? "تمت إضافة الحساب" : "Account added");
    reloadBanks();
  }

  async function deleteBank(id: string, iban: string) {
    if (
      !confirm(
        isAr
          ? `أرشفة الحساب ${iban.slice(
              0,
              8
            )}...؟ سيبقى محفوظاً في سجلك ولن يُستخدم في طلبات السحب الجديدة.`
          : `Archive account ${iban.slice(
              0,
              8
            )}...? It will remain saved in your records and will not be used for new withdrawal requests.`
      )
    )
      return;
    const response = await fetch(`/api/bank-accounts/${id}`, {
      method: "DELETE",
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      flash(
        data.error ||
          (isAr ? "تعذرت أرشفة الحساب" : "Failed to archive account")
      );
      return;
    }
    flash(isAr ? "تمت أرشفة الحساب البنكي" : "Bank account archived");
    reloadBanks();
  }

  async function setDefaultAccount(id: string) {
    try {
      const response = await fetch(`/api/bank-accounts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ isDefault: true }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false)
        throw new Error(
          result.error ||
            (isAr
              ? "تعذر تعيين الحساب الافتراضي"
              : "Failed to set default account")
        );
      flash(isAr ? "تم تعيين الحساب الافتراضي" : "Default account set");
      reloadBanks();
    } catch (error) {
      flash(
        error instanceof Error
          ? error.message
          : isAr
            ? "تعذر الاتصال بالخادم"
            : "Unable to connect to server"
      );
    }
  }

  const FAQ_DATA = isAr
    ? [
        { q: "كيف أقدم طلب سحب؟", a: "من صفحة العمليات، اضغط على طلب جديد واختر سحب. أدخل المبلغ وبيانات الحساب البنكي، ثم أرسل الطلب. سيتم مراجعته من قِبل المدير." },
        { q: "متى تُضاف الأرباح إلى حسابي؟", a: "تُضاف الأرباح يدوياً من قِبل المدير بعد كل فترة توزيع. تظهر فوراً في المحفظة ولوحة التحكم بعد اعتمادها." },
        { q: "كيف أُحدث حسابي البنكي؟", a: "من الحساب → الحسابات البنكية، اضغط على إضافة حساب وأدخل بيانات الحساب. سيظهر في القائمة فوراً، ويمكنك تعيينه كافتراضي." },
        { q: "كيف أُغير كلمة المرور؟", a: "من الحساب → الخصوصية والأمان → كلمة المرور. أدخل الكلمة الحالية والجديدة، وستُحفظ فوراً." },
        { q: "هل يمكنني الحصول على كشف حساب؟", a: "نعم، من المحفظة أو لوحة التحكم، اضغط على زر كشف PDF لتحميل كشف شامل بكل الاستثمارات والأرباح." },
        { q: "كيف أطلب إيقاف حسابي؟", a: "تواصل مع الإدارة لطلب إيقاف الحساب أو أرشفته. لا يتم حذف السجلات المالية أو الطلبات نهائياً من واجهة المستثمر." },
        { q: "هل المنصة تقدم استشارات استثمارية؟", a: "لا. صروح الاستثمار منصة لإدارة علاقات المستثمرين. جميع القرارات الاستثمارية تُتخذ من قِبل المدير، والمنصة تسهل التواصل والتوثيق." },
      ]
    : [
        { q: "How do I submit a withdrawal request?", a: "From the Transactions page, press New request and choose Withdraw. Enter the amount and your bank account details, then submit. It will be reviewed by the manager." },
        { q: "When are profits added to my account?", a: "Profits are added manually by the manager after each distribution period. They appear immediately in the portfolio and dashboard once approved." },
        { q: "How do I update my bank account?", a: "From Account → Bank accounts, press Add account and enter the account details. It will appear in the list immediately, and you can set it as default." },
        { q: "How do I change my password?", a: "From Account → Privacy & Security → Password. Enter your current and new password, and it will be saved immediately." },
        { q: "Can I get an account statement?", a: "Yes, from Portfolio or Dashboard, press the PDF statement button to download a comprehensive statement of all investments and profits." },
        { q: "How do I request to suspend my account?", a: "Contact management to request suspending or archiving your account. Financial records and requests are not permanently deleted from the investor interface." },
        { q: "Does the platform provide investment advice?", a: "No. Sorouh Investment is an investor relationship management platform. All investment decisions are made by the manager, and the platform facilitates communication and documentation." },
      ];

  async function handleSendFeedback() {
    if (!feedbackText.trim())
      return flash(
        isAr ? "يرجى كتابة ملاحظاتك" : "Please write your feedback"
      );
    setFeedbackSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `${isAr ? "[ملاحظة]" : "[Feedback]"} ${feedbackText.trim()}`,
        }),
      });
      if (res.ok) {
        flash(
          isAr
            ? "تم إرسال ملاحظاتك، شكراً لك!"
            : "Your feedback has been sent, thank you!"
        );
        setFeedbackModal(false);
        setFeedbackText("");
      } else {
        flash(isAr ? "فشل إرسال الملاحظات" : "Failed to send feedback");
      }
    } catch {
      flash(isAr ? "خطأ في الاتصال بالخادم" : "Server connection error");
    } finally {
      setFeedbackSending(false);
    }
  }

  async function handleToggleHideOnline(v: boolean) {
    setHideOnline(v);
    try {
      const res = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hideOnline: v }),
      });
      if (res.ok) {
        flash(
          v
            ? isAr
              ? "تم إخفاء حالة الاتصال"
              : "Online status hidden"
            : isAr
              ? "تم إظهار حالة الاتصال"
              : "Online status visible"
        );
        reload();
      } else {
        setHideOnline(!v);
        flash(isAr ? "فشل التحديث" : "Update failed");
      }
    } catch {
      setHideOnline(!v);
      flash(isAr ? "خطأ في الاتصال" : "Connection error");
    }
  }

  async function handleDeleteAccount() {
    try {
      const res = await fetch("/api/portal/profile", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      flash(
        data.error ||
          (res.ok
            ? isAr
              ? "تم إرسال الطلب"
              : "Request sent"
            : isAr
              ? "تعذر تنفيذ الطلب"
              : "Unable to process request")
      );
      setDeleteModal(false);
    } catch {
      flash(isAr ? "خطأ في الاتصال بالخادم" : "Server connection error");
    }
  }

  function exportData() {
    const dataToExport = {
      investor,
      bankAccounts,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sorouh-investor-data-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash(isAr ? "تم تصدير البيانات" : "Data exported");
  }

  async function startTwoFASetup() {
    setSetupLoading(true);
    setSetupError(null);
    try {
      const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const d = await res.json();
      if (!res.ok)
        throw new Error(d.error || (isAr ? "فشل الإعداد" : "Setup failed"));
      setQrCode(d.qrCode);
      setSecret(d.secret);
      setTwoFAModal(true);
    } catch (err: any) {
      setSetupError(err.message);
    }
    setSetupLoading(false);
  }

  async function confirmTwoFA() {
    if (!/^\d{6}$/.test(verifyCode))
      return setSetupError(isAr ? "أدخل 6 أرقام" : "Enter 6 digits");
    setSetupLoading(true);
    setSetupError(null);
    const res = await fetch("/api/auth/2fa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: verifyCode }),
    });
    setSetupLoading(false);
    if (!res.ok)
      return setSetupError(isAr ? "فشل التحقق" : "Verification failed");
    setTwoFAModal(false);
    setVerifyCode("");
    flash(isAr ? "تم تفعيل 2FA" : "2FA enabled");
    reload();
  }

  async function disableTwoFA() {
    if (!/^\d{6}$/.test(verifyCode))
      return setSetupError(isAr ? "أدخل 6 أرقام" : "Enter 6 digits");
    setSetupLoading(true);
    setSetupError(null);
    const res = await fetch("/api/auth/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: verifyCode }),
    });
    setSetupLoading(false);
    if (!res.ok)
      return setSetupError(isAr ? "فشل الإيقاف" : "Failed to disable");
    setTwoFADisableModal(false);
    setVerifyCode("");
    flash(isAr ? "تم إيقاف 2FA" : "2FA disabled");
    reload();
  }

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text);
    flash(isAr ? `تم نسخ ${label}` : `Copied ${label}`);
  }

  const sortedSessions = [...loginHistory].slice(0, 15);
  const otherSessionsCount = sortedSessions.filter(
    (s: any) => s.id !== currentSessionId
  ).length;

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );

  /* قائمة الإعدادات */
  const SECTIONS: {
    id: string;
    icon: any;
    color: string;
    title: string;
    sub: string;
    tone: "emerald" | "gold" | "blue" | "amber" | "violet" | "slate";
  }[] = [
    {
      id: "info",
      icon: User,
      color: "rgb(var(--brand-500))",
      title: isAr ? "المعلومات الشخصية" : "Personal information",
      sub: isAr ? "الاسم البريد الهاتف" : "Name, email, phone",
      tone: "emerald",
    },
    {
      id: "security",
      icon: Shield,
      color: "rgb(var(--brand-500))",
      title: isAr ? "الخصوصية والأمان" : "Privacy & Security",
      sub: isAr ? "2FA كلمة المرور الجلسات" : "2FA, password, sessions",
      tone: "emerald",
    },
    {
      id: "accountVerification",
      icon: ShieldCheck,
      color: "rgb(var(--warning))",
      title: isAr ? "توثيق الحساب" : "Account Verification",
      sub: isAr
        ? "حالة التوثيق ومعلوماتك"
        : "Verification status and info",
      tone: "gold",
    },
    {
      id: "bank",
      icon: CreditCard,
      color: "rgb(var(--info))",
      title: isAr ? "الحسابات البنكية" : "Bank accounts",
      sub: isAr
        ? "إدارة البنوك والحسابات"
        : "Manage banks and accounts",
      tone: "blue",
    },
    {
      id: "currency",
      icon: Coins,
      color: "rgb(var(--icon-yellow))",
      title: isAr ? "العملة المفضلة" : "Preferred currency",
      sub: isAr ? "اختر عملة العرض" : "Select display currency",
      tone: "amber",
    },
    {
      id: "appearance",
      icon: Paintbrush,
      color: "rgb(var(--icon-dark))",
      title: isAr ? "المظهر والواجهة" : "Appearance & Interface",
      sub: isAr ? "الوضع الداكن والفاتح" : "Dark and light mode",
      tone: "slate",
    },
    {
      id: "help",
      icon: HelpCircle,
      color: "rgb(var(--icon-gray))",
      title: isAr ? "المساعدة والدعم" : "Help & Support",
      sub: isAr ? "الأسئلة الشائعة، تواصل" : "FAQs and contact",
      tone: "slate",
    },
    {
      id: "advanced",
      icon: Settings2,
      color: "rgb(var(--icon-dark))",
      title: isAr ? "خيارات متقدمة" : "Advanced Options",
      sub: isAr
        ? "تصدير البيانات، طلب إيقاف الحساب"
        : "Export data, request account suspension",
      tone: "slate",
    },
  ];

  const toneClasses: Record<string, string> = {
    emerald: "bg-brand-500/15 text-brand-300 border-brand-400/25",
    gold: "bg-warning/15 text-warning border-warning/25",
    blue: "bg-info/15 text-info border-info/25",
    amber: "bg-warning/15 text-warning border-warning/25",
    violet: "bg-accent/15 text-accent border-accent/25",
    slate: "bg-ink-muted/15 text-ink-secondary border-line/40",
  };

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="sorouh-investor-page sorouh-profile-page min-h-screen bg-surface-base pb-24 text-ink"
    >
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgb(var(--brand-500)/0.14),transparent_35%),radial-gradient(circle_at_bottom_left,rgb(var(--info)/0.10),transparent_35%)]" />

      <div className="relative mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {toast && (
          <div className="fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-xl border border-line bg-surface px-5 py-3 text-sm font-bold text-ink shadow-xl flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-brand-400" />
            {toast}
          </div>
        )}

        {!activeSection && (
          <>
            <InstallAppButton />

            {/* ============ بطاقة البروفايل ============ */}
            <div className="overflow-hidden rounded-3xl border border-line bg-surface">
              {/* الغلاف */}
              <div
                className="relative h-40 bg-surface-muted bg-cover bg-center sm:h-48"
                style={
                  coverSrc
                    ? { backgroundImage: `url(${coverSrc})` }
                    : {
                        backgroundImage:
                          "linear-gradient(135deg, rgb(var(--cover-1)) 0%, rgb(var(--cover-2)) 50%, rgb(var(--cover-3)) 100%)",
                      }
                }
              >
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent opacity-90" />

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverUpload}
                />

                <button
                  onClick={() => coverInputRef.current?.click()}
                  className="absolute bottom-3 end-3 flex items-center gap-2 rounded-lg border border-line/60 bg-black/60 px-3 py-1.5 text-xs font-bold text-on-brand backdrop-blur-md transition hover:bg-black/80"
                >
                  <Camera className="h-4 w-4" />
                  {isAr ? "تعديل الغلاف" : "Edit cover"}
                </button>
              </div>

              {/* الصورة الرمزية + الاسم + ID */}
              <div className="relative px-5 pb-4 pt-6">
                <div
                  className="absolute start-5 top-0 -translate-y-6 cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ")
                      fileInputRef.current?.click();
                  }}
                >
                  <div className="relative h-24 w-24">
                    <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] border-gold-400/90 bg-surface shadow-2xl ring-4 ring-surface">
                      {userAvatar ? (
                        <img
                          src={userAvatar}
                          alt="Avatar"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <SorouhAvatarFallback isAr={isAr} />
                      )}
                    </div>
                    <div className="absolute -bottom-1 -start-1 rounded-full border-2 border-surface bg-brand-500 p-1.5 text-on-brand shadow-lg">
                      {uploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="ps-32">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-extrabold text-ink">
                      {investor.name || (isAr ? "مستثمر" : "Investor")}
                    </h1>
                    {investor.accountVerified === true && <VerifiedBadge />}
                  </div>

                  {investor.publicUserId && (
                    <div className="mt-1 flex items-center gap-2 text-sm text-ink-tertiary">
                      <span className="font-mono" dir="ltr">
                        UID: {investor.publicUserId}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(
                            investor.publicUserId,
                            isAr ? "المعرّف" : "ID"
                          )
                        }
                        className="rounded-md p-1 text-ink-tertiary transition hover:bg-surface-muted/50 hover:text-ink"
                        aria-label={isAr ? "نسخ المعرّف" : "Copy ID"}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* النبذة */}
              <div className="mx-4 mb-4 flex items-center gap-3 rounded-2xl border border-line bg-surface-muted/30 px-4 py-3">
                <p className="flex-1 text-center text-xs leading-relaxed text-ink-secondary sm:text-sm">
                  {investor.bio ||
                    (isAr
                      ? "يمكنك هنا اضافة بضعة أسطر عن نفسك او استثماراتك"
                      : "You can add a few lines about yourself or your investments here")}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection("info")}
                  className="shrink-0 rounded-lg p-1.5 text-gold-500 transition hover:bg-gold-500/10"
                  aria-label={isAr ? "تعديل النبذة" : "Edit bio"}
                >
                  <Paintbrush className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* قائمة الإعدادات */}
            <div className="overflow-hidden rounded-2xl border border-line bg-surface">
              {SECTIONS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSection(s.id)}
                    className={cn(
                      "group flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors hover:bg-surface-muted/30",
                      i !== SECTIONS.length - 1 && "border-b border-line/40"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                        toneClasses[s.tone]
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {s.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-tertiary">
                        {s.sub}
                      </p>
                    </div>
                    <ChevronLeft className="h-4 w-4 shrink-0 rotate-180 text-ink-muted transition group-hover:text-ink-secondary rtl:rotate-0" />
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* ============ تفاصيل القسم ============ */}
        {activeSection && (
          <div className="space-y-4">
            <button
              onClick={() => setActiveSection(null)}
              className="flex items-center gap-1 text-sm font-bold text-brand-400 transition hover:text-brand-300"
            >
              <ChevronLeft
                className={cn("h-4 w-4", isAr ? "rotate-180" : "")}
              />{" "}
              {isAr ? "العودة للإعدادات" : "Back to settings"}
            </button>

            {activeSection === "info" && (
              <div className="space-y-5 rounded-2xl border border-line bg-surface p-5">
                <div>
                  <label className="text-xs font-bold text-ink-secondary">
                    {isAr ? "الاسم الكامل *" : "Full name *"}
                  </label>
                  <div className="relative mt-1">
                    <User className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-full rounded-xl border border-line bg-surface-muted/30 py-2.5 ps-10 pe-4 text-sm text-ink focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>

                {investor.email && (
                  <div>
                    <label className="text-xs font-bold text-ink-secondary">
                      {isAr ? "البريد الإلكتروني" : "Email address"}
                    </label>
                    <div className="relative mt-1">
                      <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                      <input
                        type="email"
                        value={investor.email}
                        disabled
                        className="w-full rounded-xl border border-line bg-surface-muted/20 py-2.5 ps-10 pe-4 text-sm text-ink-tertiary"
                      />
                    </div>
                  </div>
                )}

                {investor.publicUserId && (
                  <div>
                    <label className="text-xs font-bold text-ink-secondary">
                      {isAr ? "معرّف المستثمر" : "Investor ID"}
                    </label>
                    <div className="relative mt-1">
                      <User className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                      <input
                        type="text"
                        value={investor.publicUserId}
                        readOnly
                        className="w-full rounded-xl border border-line bg-surface-muted/20 py-2.5 ps-10 pe-4 text-sm text-ink-secondary"
                        dir="ltr"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-ink-secondary">
                    {isAr ? "رقم الجوال" : "Mobile number"}
                  </label>
                  <div className="relative mt-1">
                    <Phone className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="tel"
                      value={draftPhone}
                      onChange={(e) => setDraftPhone(e.target.value)}
                      placeholder="+966..."
                      className="w-full rounded-xl border border-line bg-surface-muted/30 py-2.5 ps-10 pe-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-ink-secondary">
                    {isAr ? "نبذة شخصية" : "Bio"}
                  </label>
                  <textarea
                    value={draftBio}
                    onChange={(e) => setDraftBio(e.target.value)}
                    placeholder={
                      isAr
                        ? "مثال: مستثمر في التقنية والعقارات..."
                        : "e.g. Investor in technology and real estate..."
                    }
                    rows={3}
                    maxLength={200}
                    className="mt-1 w-full resize-none rounded-xl border border-line bg-surface-muted/30 p-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
                  />
                  <p className="mt-1 text-end text-[10px] text-ink-muted">
                    {draftBio.length}/200
                  </p>
                </div>

                <div className="flex justify-end border-t border-line/40 pt-4">
                  <Button
                    onClick={saveProfile}
                    disabled={savingProfile}
                    className="rounded-xl bg-brand-500 text-on-brand shadow-lg shadow-brand-500/20 hover:bg-brand-600"
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 className="me-2 h-4 w-4 animate-spin" />{" "}
                        {isAr ? "جارٍ الحفظ..." : "Saving..."}
                      </>
                    ) : isAr ? (
                      "حفظ التغييرات"
                    ) : (
                      "Save changes"
                    )}
                  </Button>
                </div>
              </div>
            )}

            {activeSection === "security" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <SettingsRow
                    icon={EyeOff}
                    color="rgb(var(--icon-dark))"
                    title={
                      isAr ? "إخفاء حالة الاتصال" : "Hide online status"
                    }
                    sub={
                      hideOnline
                        ? isAr
                          ? "حالتك مخفية عن الآخرين"
                          : "Your status is hidden from others"
                        : isAr
                          ? "حالتك ظاهرة في الدردشة"
                          : "Your status is visible in chat"
                    }
                    right={
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-flex",
                            hideOnline
                              ? "bg-brand-500/15 text-brand-300"
                              : "bg-surface-muted/50 text-ink-tertiary"
                          )}
                        >
                          {hideOnline
                            ? isAr
                              ? "مفعّل"
                              : "On"
                            : isAr
                              ? "معطّل"
                              : "Off"}
                        </span>
                        <Toggle
                          checked={hideOnline}
                          onChange={handleToggleHideOnline}
                          labelOn={isAr ? "إخفاء حالة الاتصال" : "Hide online status"}
                          labelOff={isAr ? "إظهار حالة الاتصال" : "Show online status"}
                        />
                      </div>
                    }
                  />
                  <SettingsRow
                    icon={Lock}
                    color="rgb(var(--icon-red))"
                    title={isAr ? "كلمة المرور" : "Password"}
                    sub={isAr ? "تغيير كلمة المرور" : "Change password"}
                    onClick={() => setPwModal(true)}
                    chevron
                    isLast
                  />
                </div>

                <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-surface-muted/50 p-2">
                        <Monitor className="h-5 w-5 text-ink-secondary" />
                      </div>
                      <div>
                        <h3 className="font-bold text-ink">
                          {isAr ? "الأجهزة والجلسات" : "Devices and sessions"}
                        </h3>
                        <p className="text-xs text-ink-tertiary">
                          {otherSessionsCount > 0
                            ? isAr
                              ? `${otherSessionsCount} جلسة أخرى نشطة`
                              : `${otherSessionsCount} other active session(s)`
                            : isAr
                              ? "لا توجد جلسات أخرى"
                              : "No other sessions"}
                        </p>
                      </div>
                    </div>
                    {otherSessionsCount > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRevokeOthers}
                        disabled={revokingOthers}
                        className="h-8 border-danger/30 bg-transparent text-xs text-danger hover:bg-danger/10"
                      >
                        {revokingOthers ? (
                          <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <LogOut className="me-1.5 h-3.5 w-3.5" />
                        )}
                        {isAr
                          ? "إنهاء الجلسات الأخرى"
                          : "End other sessions"}
                      </Button>
                    )}
                  </div>

                  <div className="divide-y divide-line/40">
                    {sortedSessions.length === 0 ? (
                      <div className="p-8 text-center">
                        <Monitor className="mx-auto mb-2 h-8 w-8 text-ink-muted" />
                        <p className="text-sm text-ink-tertiary">
                          {isAr ? "لا يوجد سجل جلسات" : "No session history"}
                        </p>
                      </div>
                    ) : (
                      sortedSessions.map((log: any) => {
                        const info = getDeviceInfo(log.userAgent, isAr);
                        const Icon = info.icon;
                        const isCurrent = log.id === currentSessionId;
                        return (
                          <div
                            key={log.id}
                            className="flex items-start justify-between gap-3 p-4 transition-colors hover:bg-surface-muted/30"
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <div
                                className={cn(
                                  "shrink-0 rounded-xl p-2.5",
                                  isCurrent
                                    ? "bg-brand-500/15 text-brand-300"
                                    : "bg-surface-muted/50 text-ink-secondary"
                                )}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-bold text-ink">
                                    {info.name}
                                  </p>
                                  {info.browser && (
                                    <span className="text-xs text-ink-muted">
                                      · {info.browser}
                                    </span>
                                  )}
                                  {isCurrent && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 text-[10px] font-bold text-brand-300">
                                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" />
                                      {isAr ? "هذا الجهاز" : "This device"}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                                  <span className="font-mono">{log.ip}</span>
                                  <span>·</span>
                                  <span>
                                    {new Date(log.timestamp).toLocaleString(
                                      locale,
                                      {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                      }
                                    )}
                                  </span>
                                </div>
                              </div>
                            </div>
                            {!isCurrent && (
                              <button
                                onClick={() => handleEndSession(log.id)}
                                disabled={endingSession === log.id}
                                className="shrink-0 rounded-lg p-2 text-danger transition-colors hover:bg-danger/10 disabled:opacity-50"
                                title={
                                  isAr
                                    ? "إنهاء هذه الجلسة"
                                    : "End this session"
                                }
                              >
                                {endingSession === log.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <X className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeSection === "accountVerification" && (
              <div className="space-y-6">
                <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="flex items-center gap-4 border-b border-line p-6 sm:p-7">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-info/15 text-info">
                      <ShieldCheck className="h-7 w-7" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-ink sm:text-xl">
                        {isAr ? "توثيق الحساب" : "Account Verification"}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-ink-tertiary">
                        {isAr
                          ? "تعرف على حالة التوثيق الرسمية لحسابك"
                          : "View the official verification status of your account"}
                      </p>
                    </div>
                  </div>

                  {investor.accountVerified === true ? (
                    <div className="space-y-5 p-6 sm:p-7">
                      <div className="flex flex-wrap items-center gap-3">
                        <VerifiedBadge />
                        <span className="text-base font-bold text-brand-300">
                          {isAr
                            ? "تم توثيق حسابك بنجاح"
                            : "Your account has been successfully verified"}
                        </span>
                      </div>
                      <div className="rounded-2xl border border-brand-400/20 bg-brand-500/5 p-5">
                        <div className="flex items-start gap-3">
                          <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-brand-400" />
                          <p className="text-sm leading-7 text-brand-600 dark:text-brand-200">
                            {isAr
                              ? "حسابك موثّق حاليًا. تظهر علامة التوثيق بجانب اسمك في صفحة حسابك والمواضع التي تدعم عرض حالة التوثيق."
                              : "Your account is currently verified. The verification badge appears next to your name on your profile and wherever verification status is displayed."}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-5 p-6 sm:p-7">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-2 rounded-full border border-warning/20 bg-warning/10 px-4 py-2 text-sm font-bold text-warning">
                          <AlertCircle className="h-5 w-5" />
                          {isAr ? "غير موثّق" : "Not Verified"}
                        </span>
                        <span className="text-base font-semibold text-ink">
                          {isAr
                            ? "لم يكتمل توثيق حسابك بعد"
                            : "Your account verification is not complete yet"}
                        </span>
                      </div>
                      <div className="rounded-2xl border border-warning/20 bg-warning/5 p-5">
                        <p className="text-sm leading-7 text-warning">
                          {isAr
                            ? "حسابك غير موثّق حاليًا. يمكنك الانتقال إلى صفحة توثيق الحساب للاطلاع على المتطلبات وتقديم طلبك ومتابعة مراجعته."
                            : "Your account is not currently verified. Visit the account verification page to review the requirements, submit your request, and follow its review."}
                        </p>
                      </div>
                      <a
                        href="/portal/account-verification"
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-base font-bold text-on-brand shadow-sm transition hover:bg-brand-600"
                      >
                        <ShieldCheck className="h-5 w-5" />
                        {isAr
                          ? "الانتقال إلى توثيق الحساب"
                          : "Go to Account Verification"}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeSection === "bank" && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    onClick={() => setAddBank(!addBank)}
                    size="sm"
                    className={cn(
                      addBank
                        ? "bg-surface-muted/60 text-ink"
                        : "rounded-xl bg-brand-500 text-on-brand shadow-lg shadow-brand-500/20 hover:bg-brand-600"
                    )}
                  >
                    {addBank ? (
                      <X className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    {addBank
                      ? isAr
                        ? "إلغاء"
                        : "Cancel"
                      : isAr
                        ? "إضافة حساب"
                        : "Add account"}
                  </Button>
                </div>

                {addBank && (
                  <div className="space-y-4 rounded-2xl border border-brand-400/20 bg-surface p-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="text-xs font-bold text-ink-secondary">
                          {isAr ? "اسم البنك" : "Bank name"}
                        </label>
                        <input
                          value={newBank.bankName}
                          onChange={(e) =>
                            setNewBank({ ...newBank, bankName: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-line bg-surface-muted/30 px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                          placeholder={isAr ? "مصرف الراجحي" : "Al Rajhi Bank"}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-ink-secondary">
                          {isAr ? "اسم صاحب الحساب" : "Account holder name"}
                        </label>
                        <input
                          value={newBank.accountHolder}
                          onChange={(e) =>
                            setNewBank({
                              ...newBank,
                              accountHolder: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-line bg-surface-muted/30 px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                          placeholder={isAr ? "الاسم كما في البنك" : "Name as shown in bank"}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-ink-secondary">
                          {isAr ? "رقم الآيبان (IBAN)" : "IBAN number"}
                        </label>
                        <input
                          value={newBank.iban}
                          onChange={(e) =>
                            setNewBank({
                              ...newBank,
                              iban: e.target.value.toUpperCase(),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-line bg-surface-muted/30 px-3 py-2 font-mono text-sm text-ink focus:border-brand-500 focus:outline-none"
                          placeholder="SA00..."
                          dir="ltr"
                        />
                      </div>
                    </div>
                    {bankError && (
                      <p className="text-xs text-danger">{bankError}</p>
                    )}
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setAddBank(false)}>
                        {isAr ? "إلغاء" : "Cancel"}
                      </Button>
                      <Button
                        onClick={addBankAccount}
                        disabled={submittingBank}
                        className="rounded-xl bg-brand-500 px-6 text-on-brand hover:bg-brand-600"
                      >
                        {isAr ? "حفظ الحساب" : "Save account"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 pt-2 sm:grid-cols-2">
                  {bankAccounts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line p-12 text-center sm:col-span-2">
                      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-surface-muted/30">
                        <CreditCard className="h-8 w-8 text-ink-muted" />
                      </div>
                      <p className="text-sm text-ink-tertiary">
                        {isAr
                          ? "لا توجد حسابات بنكية مضافة."
                          : "No bank accounts added."}
                      </p>
                    </div>
                  ) : (
                    bankAccounts.map((acc: any) => {
                      const rawIban = String(acc.iban || "")
                        .replace(/\s+/g, "")
                        .toUpperCase();
                      const ibanGroups = rawIban.match(/.{1,4}/g) || [];
                      const ibanFormatted = ibanGroups.join(" ") || "—";
                      const bankLabel = String(acc.bankName || "").trim();
                      const isSnb =
                        /snb|national bank of saudi|البنك الأهلي السعودي|الأهلي السعودي/i.test(
                          bankLabel
                        );
                      return (
                        <div
                          key={acc.id}
                          className="group relative flex aspect-[1.556/1] min-h-0 w-full select-none flex-col justify-between overflow-hidden rounded-[26px] border border-white/70 p-4 shadow-[0_18px_38px_rgba(0,65,49,0.22)] ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_46px_rgba(0,65,49,0.28)] sm:rounded-[32px] sm:p-6 lg:rounded-[38px] lg:p-7"
                          style={{
                            background: acc.isDefault
                              ? "radial-gradient(ellipse at 95% 5%, rgba(214,255,238,.82) 0%, rgba(20,164,119,.48) 23%, transparent 48%), linear-gradient(125deg, #005b45 0%, #006b50 42%, #008d68 72%, #004b3b 100%)"
                              : "radial-gradient(ellipse at 95% 5%, rgba(214,255,238,.62) 0%, rgba(20,164,119,.34) 23%, transparent 48%), linear-gradient(125deg, #123f39 0%, #075c4b 48%, #087b61 75%, #073d35 100%)",
                          }}
                        >
                          <div className="pointer-events-none absolute -right-16 -top-20 h-[78%] w-[58%] rounded-full bg-emerald-100/25 blur-[42px]" />
                          <svg
                            className="pointer-events-none absolute inset-0 h-full w-full"
                            viewBox="0 0 825 530"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M0 0H825V145C710 220 625 275 535 365C475 425 420 485 365 530H0Z"
                              fill="url(#sorouhCardWave)"
                              opacity=".22"
                            />
                            <path
                              d="M825 150C700 235 620 285 525 380C460 445 405 495 365 530"
                              fill="none"
                              stroke="rgba(180,255,225,.34)"
                              strokeWidth="2"
                            />
                            <path
                              d="M825 218C700 270 625 340 545 420C485 480 450 510 420 530"
                              fill="none"
                              stroke="rgba(180,255,225,.2)"
                              strokeWidth="2"
                            />
                            <path
                              d="M0 165C150 150 225 235 340 300C465 370 575 390 700 320C755 290 795 260 825 235"
                              fill="none"
                              stroke="rgba(0,45,38,.12)"
                              strokeWidth="2"
                            />
                            <defs>
                              <linearGradient
                                id="sorouhCardWave"
                                x1="0"
                                y1="0"
                                x2="1"
                                y2="1"
                              >
                                <stop offset="0" stopColor="#c9ffeb" stopOpacity=".12" />
                                <stop offset=".55" stopColor="#21d69a" stopOpacity=".18" />
                                <stop offset="1" stopColor="#003f35" stopOpacity=".08" />
                              </linearGradient>
                            </defs>
                          </svg>
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/10" />

                          <div
                            dir="ltr"
                            className="relative z-10 grid grid-cols-[minmax(0,.82fr)_minmax(0,1.55fr)_auto] items-center gap-2 sm:gap-3"
                          >
                            <div className="min-w-0 self-start">
                              <p className="text-[clamp(30px,4.2vw,46px)] font-black italic leading-[0.9] tracking-[-0.085em] text-white drop-shadow-sm">
                                VISA
                              </p>
                              <p className="mt-2 whitespace-nowrap text-[clamp(9px,1.25vw,14px)] font-extrabold uppercase tracking-[0.16em] text-white/85 sm:tracking-[0.19em]">
                                {acc.currency || "SAR"} DEBIT
                              </p>
                            </div>
                            <div className="min-w-0 border-e border-white/70 pe-2 text-center sm:pe-4">
                              <p className="truncate text-[clamp(12px,1.8vw,21px)] font-extrabold leading-tight text-white drop-shadow-sm">
                                {isSnb ? "البنك الأهلي السعودي" : bankLabel}
                              </p>
                              <p className="mt-1 truncate text-[clamp(7px,1.15vw,13px)] font-medium text-white/90">
                                {isSnb
                                  ? "National Bank of Saudi Arabia"
                                  : isAr
                                    ? "الحساب البنكي"
                                    : "BANK ACCOUNT"}
                              </p>
                            </div>
                            {isSnb ? (
                              <div
                                className="flex shrink-0 flex-col items-center justify-center"
                                aria-label="SNB"
                              >
                                <svg
                                  viewBox="0 0 64 52"
                                  className="h-9 w-11 sm:h-11 sm:w-[52px]"
                                  role="img"
                                  aria-hidden="true"
                                >
                                  <path d="M31 2 48 18 39 27 31 18 23 27 14 18Z" fill="#9BCB22" />
                                  <path d="M14 19 29 34 20 45 2 27Z" fill="#006B50" />
                                  <path d="M50 19 35 34 44 45 62 27Z" fill="#004C3B" />
                                </svg>
                                <span className="-mt-0.5 text-[clamp(17px,2.1vw,25px)] font-black leading-none tracking-[-0.06em] text-[#003d36]">
                                  SNB
                                </span>
                              </div>
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/45 bg-white/10 text-lg font-black text-white shadow-inner backdrop-blur-sm sm:h-14 sm:w-14 sm:text-2xl">
                                {bankLabel.charAt(0).toUpperCase() || "B"}
                              </div>
                            )}
                          </div>

                          <div
                            dir="ltr"
                            className="relative z-10 mt-2 flex items-center gap-5 sm:mt-4 sm:gap-7"
                          >
                            <div className="relative h-[54px] w-[72px] overflow-hidden rounded-[11px] border border-amber-700/60 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 shadow-[inset_0_1px_4px_rgba(255,255,255,.75),0_3px_7px_rgba(0,0,0,.2)] sm:h-[72px] sm:w-[108px] sm:rounded-[15px]">
                              <span className="absolute inset-x-0 top-1/3 border-t-2 border-amber-900/40" />
                              <span className="absolute inset-x-0 top-2/3 border-t-2 border-amber-900/40" />
                              <span className="absolute inset-y-0 left-1/2 border-l-2 border-amber-900/40" />
                            </div>
                            <Wifi className="h-8 w-8 rotate-90 text-white drop-shadow-sm sm:h-9 sm:w-9" />
                          </div>

                          <div
                            dir="ltr"
                            className="relative z-10 mt-1 min-w-0 sm:mt-3"
                          >
                            <p
                              className="whitespace-nowrap font-mono text-[clamp(11px,2.25vw,22px)] font-bold leading-relaxed tracking-[0.075em] text-white drop-shadow-sm sm:tracking-[0.12em]"
                              dir="ltr"
                            >
                              {ibanFormatted}
                            </p>
                          </div>

                          <div
                            dir="ltr"
                            className="relative z-10 mt-1 flex flex-wrap items-end justify-between gap-2 sm:mt-3 sm:flex-nowrap sm:gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/75 sm:text-sm">
                                CARD HOLDER
                              </p>
                              <p
                                className="w-full truncate whitespace-nowrap text-left text-[clamp(14px,2vw,23px)] font-extrabold leading-tight text-white drop-shadow-sm"
                                dir="rtl"
                                style={{
                                  whiteSpace: "nowrap",
                                  direction: "rtl",
                                  textAlign: "left",
                                }}
                              >
                                {acc.accountHolder}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                              {acc.isDefault ? (
                                <span
                                  style={{
                                    backgroundColor: "#ffffff",
                                    color: "#065f46",
                                    borderColor: "#ffffff",
                                  }}
                                  className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-extrabold shadow-sm sm:min-h-[52px] sm:px-4 sm:text-base"
                                >
                                  <Star className="h-4 w-4 fill-emerald-700 sm:h-5 sm:w-5" />
                                  {isAr ? "افتراضي" : "Default"}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDefaultAccount(acc.id)}
                                  style={{
                                    backgroundColor: "#ffffff",
                                    color: "#065f46",
                                    borderColor: "#ffffff",
                                  }}
                                  className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-extrabold shadow-sm transition hover:-translate-y-0.5 sm:min-h-[52px] sm:px-4 sm:text-base"
                                >
                                  <Star className="h-4 w-4 sm:h-5 sm:w-5" />
                                  {isAr ? "افتراضي" : "Default"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  copyToClipboard(
                                    acc.iban,
                                    isAr ? "الآيبان" : "IBAN"
                                  )
                                }
                                style={{
                                  backgroundColor: "#ffffff",
                                  color: "#064e3b",
                                  borderColor: "#ffffff",
                                }}
                                className="flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition hover:-translate-y-0.5 sm:h-[58px] sm:w-[58px] sm:rounded-2xl"
                                title={isAr ? "نسخ الآيبان" : "Copy IBAN"}
                                aria-label={isAr ? "نسخ الآيبان" : "Copy IBAN"}
                              >
                                <Copy className="h-[19px] w-[19px] sm:h-6 sm:w-6" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteBank(acc.id, acc.iban)}
                                style={{
                                  backgroundColor: "#ffffff",
                                  color: "#064e3b",
                                  borderColor: "#ffffff",
                                }}
                                className="flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition hover:-translate-y-0.5 hover:text-rose-700 sm:h-[58px] sm:w-[58px] sm:rounded-2xl"
                                title={isAr ? "أرشفة الحساب" : "Archive account"}
                                aria-label={isAr ? "أرشفة الحساب" : "Archive account"}
                              >
                                <Trash2 className="h-[19px] w-[19px] sm:h-6 sm:w-6" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeSection === "currency" && (
              <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
                    const isActive = currency === code;
                    return (
                      <button
                        key={code}
                        onClick={() => {
                          setCurrency(code);
                          flash(
                            isAr
                              ? `تم تغيير العملة إلى ${currName(code)}`
                              : `Currency changed to ${currName(code)}`
                          );
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center rounded-xl border-2 p-4 text-center transition",
                          isActive
                            ? "border-brand-500 bg-brand-500/10"
                            : "border-line hover:border-line/60"
                        )}
                      >
                        <Globe
                          className={cn(
                            "mb-1 h-6 w-6",
                            isActive ? "text-brand-400" : "text-ink-muted"
                          )}
                        />
                        <p
                          className={cn(
                            "text-sm font-bold",
                            isActive ? "text-brand-300" : "text-ink"
                          )}
                        >
                          {code}
                        </p>
                        <p className="text-[10px] text-ink-muted">
                          {currName(code)}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-xl bg-surface-muted/30 p-4 text-xs">
                  <div className="mb-1 flex justify-between">
                    <span className="font-bold text-ink-secondary">
                      {isAr ? "سعر الصرف الحالي" : "Current exchange rate"}
                    </span>
                    <span className="text-ink-muted">
                      {lastUpdated
                        ? new Date(lastUpdated).toLocaleTimeString(locale)
                        : "—"}
                    </span>
                  </div>
                  <p className="font-mono text-ink">
                    1 USD ≈ {(rates[currency] || 1).toFixed(4)}{" "}
                    {currSymbol(currency)}
                    {currency !== "USD" && (
                      <>
                        <br />
                        <span className="text-[10px] text-ink-muted">
                          1 {currSymbol(currency)} ≈{" "}
                          {(1 / (rates[currency] || 1)).toFixed(4)} USD
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}

            {activeSection === "appearance" && (
              <div className="space-y-4">
                <InstallAppButton />

                <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="border-b border-line/40 p-5">
                    <p className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
                      <Sun className="h-4 w-4 text-gold-400" />{" "}
                      {isAr ? "ثيم التطبيق" : "App theme"}
                    </p>
                    <Segmented
                      options={[
                        {
                          label: isAr ? "ساطع" : "Light",
                          value: "light",
                          icon: Sun,
                        },
                        {
                          label: isAr ? "داكن" : "Dark",
                          value: "dark",
                          icon: Moon,
                        },
                        {
                          label: isAr ? "النظام" : "System",
                          value: "system",
                          icon: Smartphone,
                        },
                      ]}
                      value={theme}
                      onChange={(v) => setTheme(v)}
                    />
                  </div>
                  <div className="border-b border-line/40 p-5">
                    <p className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
                      <FileText className="h-4 w-4 text-info" />{" "}
                      {isAr ? "حجم الخط" : "Font size"}
                    </p>
                    <Segmented
                      options={[
                        { label: isAr ? "صغير" : "Small", value: "small" },
                        { label: isAr ? "متوسط" : "Medium", value: "medium" },
                        { label: isAr ? "كبير" : "Large", value: "large" },
                      ]}
                      value={textSize}
                      onChange={(v) => setTextSize(v)}
                    />
                  </div>
                  <div className="p-5">
                    <p className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
                      <Paintbrush className="h-4 w-4 text-accent" />{" "}
                      {isAr ? "لون التمييز (Accent)" : "Accent color"}
                    </p>
                    <div className="flex gap-3">
                      {[
                        "#10b981",
                        "#3b82f6",
                        "#8b5cf6",
                        "#f59e0b",
                        "#ef4444",
                      ].map((c) => (
                        <button
                          key={c}
                          onClick={() => setAccentColor(c)}
                          className={cn(
                            "flex h-10 w-10 items-center justify-center rounded-full border-2 transition",
                            accentColor === c
                              ? "scale-110 border-line shadow-md"
                              : "border-transparent hover:scale-105"
                          )}
                          style={{ backgroundColor: c }}
                          aria-label={
                            isAr
                              ? `تغيير لون التمييز إلى ${c}`
                              : `Change accent color to ${c}`
                          }
                        >
                          {accentColor === c && (
                            <Check className="h-4 w-4 text-on-brand drop-shadow" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-surface p-4">
                  <SettingsRow
                    icon={ImageIcon}
                    color="rgb(var(--icon-orange))"
                    title={isAr ? "خلفية الدردشة" : "Chat background"}
                    sub={
                      chatBackground
                        ? isAr
                          ? "خلفية مخصصة نشطة"
                          : "Custom background active"
                        : isAr
                          ? "تخصيص خلفية محادثاتك"
                          : "Customize your chat background"
                    }
                    onClick={() => setChatBgModal(true)}
                    chevron
                    isLast
                  />
                </div>
              </div>
            )}

            {activeSection === "help" && (
              <div className="overflow-hidden rounded-2xl border border-line bg-surface p-4">
                <SettingsRow
                  icon={HelpCircle}
                  color="rgb(var(--icon-gray))"
                  title={isAr ? "الأسئلة الشائعة" : "FAQs"}
                  sub={
                    isAr
                      ? "إجابات لأكثر الاستفسارات شيوعاً"
                      : "Answers to common questions"
                  }
                  onClick={() => {
                    setOpenFaq(0);
                    setFaqModal(true);
                  }}
                  chevron
                />
                <SettingsRow
                  icon={MessageSquare}
                  color="rgb(var(--icon-ios-blue))"
                  title={isAr ? "اتصل بالدعم" : "Contact support"}
                  sub={
                    isAr
                      ? "محادثة فورية مع فريق الدعم"
                      : "Live chat with the support team"
                  }
                  onClick={() => setContactModal(true)}
                  chevron
                />
                <SettingsRow
                  icon={Mail}
                  color="rgb(var(--icon-purple))"
                  title={isAr ? "إرسال ملاحظات" : "Send feedback"}
                  sub={
                    isAr
                      ? "ساعدنا في تحسين المنصة"
                      : "Help us improve the platform"
                  }
                  onClick={() => setFeedbackModal(true)}
                  chevron
                  isLast
                />
              </div>
            )}

            {activeSection === "advanced" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <SettingsRow
                    icon={Download}
                    color="rgb(var(--icon-orange))"
                    title={isAr ? "تصدير البيانات" : "Export data"}
                    onClick={exportData}
                    chevron
                  />
                  <SettingsRow
                    icon={Trash2}
                    color="rgb(var(--icon-red))"
                    title={isAr ? "أرشفة الحساب" : "Archive account"}
                    onClick={() => setDeleteModal(true)}
                    chevron
                    isLast
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ============ المودالات ============ */}

      {false && twoFAModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 text-center shadow-xl">
            <h2 className="mb-4 text-lg font-bold text-ink">
              {isAr ? "تفعيل 2FA" : "Enable 2FA"}
            </h2>
            {qrCode && (
              <img
                src={qrCode || undefined}
                className="mx-auto mb-4 h-40 w-40 rounded-xl border border-line"
                alt="QR"
              />
            )}
            <input
              type="text"
              maxLength={6}
              value={verifyCode}
              onChange={(e) =>
                setVerifyCode(e.target.value.replace(/\D/g, ""))
              }
              placeholder="000000"
              className="mb-2 w-full rounded-xl border border-line bg-surface-muted/30 p-3 text-center text-2xl tracking-widest text-ink"
            />
            {setupError && (
              <p className="mb-2 text-xs text-danger">{setupError}</p>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setTwoFAModal(false)}
                className="flex-1"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                onClick={confirmTwoFA}
                className="flex-1 rounded-xl bg-brand-500 text-on-brand hover:bg-brand-600"
              >
                {isAr ? "تأكيد" : "Confirm"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {false && twoFADisableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 text-center shadow-xl">
            <h2 className="mb-4 text-lg font-bold text-ink">
              {isAr ? "إيقاف 2FA" : "Disable 2FA"}
            </h2>
            <input
              type="text"
              maxLength={6}
              value={verifyCode}
              onChange={(e) =>
                setVerifyCode(e.target.value.replace(/\D/g, ""))
              }
              placeholder="000000"
              className="mb-2 w-full rounded-xl border border-line bg-surface-muted/30 p-3 text-center text-2xl tracking-widest text-ink"
            />
            {setupError && (
              <p className="mb-2 text-xs text-danger">{setupError}</p>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setTwoFADisableModal(false)}
                className="flex-1"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                variant="danger"
                onClick={disableTwoFA}
                className="flex-1"
              >
                {isAr ? "إيقاف" : "Disable"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {pwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 text-center">
            <h2 className="mb-4 text-lg font-bold text-ink">
              {isAr ? "تغيير كلمة المرور" : "Change password"}
            </h2>
            <div className="mb-4 space-y-3">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={isAr ? "كلمة المرور الحالية" : "Current password"}
                className="w-full rounded-xl border border-line bg-surface-muted/30 p-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={
                  isAr
                    ? "كلمة المرور الجديدة (6 أحرف على الأقل)"
                    : "New password (at least 6 characters)"
                }
                className="w-full rounded-xl border border-line bg-surface-muted/30 p-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
              />
            </div>
            {pwError && <p className="mb-3 text-xs text-danger">{pwError}</p>}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setPwModal(false);
                  setPwError(null);
                  setCurrentPassword("");
                  setNewPassword("");
                }}
                className="flex-1"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                onClick={handleChangePassword}
                disabled={pwLoading}
                className="flex-1 rounded-xl bg-brand-500 text-on-brand hover:bg-brand-600"
              >
                {pwLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isAr ? (
                  "تغيير"
                ) : (
                  "Change"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {faqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-line bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-line p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-surface-muted/50 p-2">
                  <HelpCircle className="h-5 w-5 text-ink-secondary" />
                </div>
                <div>
                  <h2 className="font-bold text-ink">
                    {isAr ? "الأسئلة الشائعة" : "FAQs"}
                  </h2>
                  <p className="text-xs text-ink-tertiary">
                    {isAr
                      ? "إجابات لأكثر الاستفسارات شيوعاً"
                      : "Answers to common questions"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setFaqModal(false)}
                className="rounded-lg p-1.5 hover:bg-surface-muted/50"
              >
                <X className="h-5 w-5 text-ink-tertiary" />
              </button>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {FAQ_DATA.map((faq, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-xl border border-line"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex w-full items-center justify-between gap-3 p-4 text-start transition-colors hover:bg-surface-muted/30"
                  >
                    <span className="text-sm font-bold text-ink">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-ink-muted transition-transform",
                        openFaq === i && "rotate-180"
                      )}
                    />
                  </button>
                  {openFaq === i && (
                    <div className="border-t border-line/40 px-4 pb-4 pt-3 text-sm leading-relaxed text-ink-secondary">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t border-line p-4">
              <Button
                variant="outline"
                onClick={() => setFaqModal(false)}
                className="w-full"
              >
                {isAr ? "إغلاق" : "Close"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {contactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-line p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-info/15 p-2">
                  <MessageSquare className="h-5 w-5 text-info" />
                </div>
                <div>
                  <h2 className="font-bold text-ink">
                    {isAr ? "اتصل بالدعم" : "Contact support"}
                  </h2>
                  <p className="text-xs text-ink-tertiary">
                    {isAr ? "نحن هنا لمساعدتك" : "We are here to help"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setContactModal(false)}
                className="rounded-lg p-1.5 hover:bg-surface-muted/50"
              >
                <X className="h-5 w-5 text-ink-tertiary" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <Link
                href="/portal/messages"
                onClick={() => setContactModal(false)}
                className="flex items-center gap-3 rounded-xl border border-line p-4 transition-all hover:border-brand-400/40 hover:bg-brand-500/5"
              >
                <div className="rounded-lg bg-brand-500/15 p-2.5">
                  <MessageSquare className="h-5 w-5 text-brand-300" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-ink">
                    {isAr ? "محادثة فورية" : "Live chat"}
                  </p>
                  <p className="text-xs text-ink-tertiary">
                    {isAr
                      ? "تحدث مع فريق الدعم مباشرة"
                      : "Talk directly with the support team"}
                  </p>
                </div>
                <ChevronLeft className="h-4 w-4 rotate-180 text-ink-muted rtl:rotate-0" />
              </Link>
              <a
                href="mailto:support@investordesk.example"
                onClick={() => setContactModal(false)}
                className="flex items-center gap-3 rounded-xl border border-line p-4 transition-all hover:border-info/40 hover:bg-info/5"
              >
                <div className="rounded-lg bg-info/15 p-2.5">
                  <Mail className="h-5 w-5 text-info" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-ink">
                    {isAr ? "البريد الإلكتروني" : "Email"}
                  </p>
                  <p className="text-xs text-ink-tertiary">
                    {isAr
                      ? "التواصل مع دعم صروح الاستثمار"
                      : "Contact Sorouh Investment support"}
                  </p>
                </div>
                <ChevronLeft className="h-4 w-4 rotate-180 text-ink-muted rtl:rotate-0" />
              </a>
              <div className="space-y-1 rounded-xl bg-surface-muted/30 p-4">
                <p className="text-xs text-ink-tertiary">
                  <span className="font-bold text-ink">
                    {isAr ? "ساعات العمل:" : "Working hours:"}
                  </span>{" "}
                  {isAr
                    ? "الأحد - الخميس، 9:00 ص - 5:00 م"
                    : "Sunday - Thursday, 9:00 AM - 5:00 PM"}
                </p>
                <p className="text-xs text-ink-tertiary">
                  <span className="font-bold text-ink">
                    {isAr ? "متوسط وقت الرد:" : "Average response time:"}
                  </span>{" "}
                  {isAr ? "خلال 24 ساعة" : "Within 24 hours"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {feedbackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-line p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-accent/15 p-2">
                  <Mail className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <h2 className="font-bold text-ink">
                    {isAr ? "إرسال ملاحظات" : "Send feedback"}
                  </h2>
                  <p className="text-xs text-ink-tertiary">
                    {isAr ? "رأيك يهمنا" : "Your opinion matters"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setFeedbackModal(false)}
                className="rounded-lg p-1.5 hover:bg-surface-muted/50"
              >
                <X className="h-5 w-5 text-ink-tertiary" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-sm text-ink-secondary">
                {isAr
                  ? "ساعدنا في تحسين المنصة. أخبرنا عن أي مشكلة واجهتها أو أي ميزة تود رؤيتها."
                  : "Help us improve the platform. Tell us about any issue you faced or any feature you'd like to see."}
              </p>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                rows={5}
                maxLength={500}
                placeholder={
                  isAr ? "اكتب ملاحظاتك هنا..." : "Write your feedback here..."
                }
                className="w-full resize-none rounded-xl border border-line bg-surface-muted/30 p-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none"
              />
              <p className="text-end text-[10px] text-ink-muted">
                {feedbackText.length}/500
              </p>
            </div>
            <div className="flex gap-2 border-t border-line p-4">
              <Button
                variant="outline"
                onClick={() => {
                  setFeedbackModal(false);
                  setFeedbackText("");
                }}
                className="flex-1"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                onClick={handleSendFeedback}
                disabled={feedbackSending || !feedbackText.trim()}
                className="flex-1 rounded-xl bg-brand-500 text-on-brand hover:bg-brand-600"
              >
                {feedbackSending ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />{" "}
                    {isAr ? "جارٍ الإرسال..." : "Sending..."}
                  </>
                ) : (
                  <>
                    <Send className="me-2 h-4 w-4" />{" "}
                    {isAr ? "إرسال" : "Send"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger/15">
              <AlertCircle className="h-7 w-7 text-danger" />
            </div>
            <h2 className="mb-2 text-lg font-bold text-ink">
              {isAr
                ? "الحذف النهائي غير متاح"
                : "Permanent deletion is not available"}
            </h2>
            <p className="mb-4 text-xs text-ink-tertiary">
              {isAr
                ? "لحماية الأرصدة والطلبات والسجل المالي، لا يُحذف الحساب نهائياً من هذه الشاشة. تواصل مع الإدارة لطلب إيقاف الحساب أو أرشفته وفق الإجراء المعتمد."
                : "To protect balances, requests, and financial records, the account cannot be permanently deleted from this screen. Contact management to request suspending or archiving your account according to the approved procedure."}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setDeleteModal(false)}
                className="flex-1"
              >
                {isAr ? "إغلاق" : "Close"}
              </Button>
              <Button
                variant="danger"
                onClick={handleDeleteAccount}
                className="flex-1"
              >
                {isAr ? "عرض سبب المنع" : "Show reason"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {chatBgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-line p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-warning/15 p-2">
                  <ImageIcon className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <h2 className="font-bold text-ink">
                    {isAr ? "خلفية الدردشة" : "Chat background"}
                  </h2>
                  <p className="text-xs text-ink-tertiary">
                    {isAr
                      ? "صورة تُطبَّق على محادثاتك"
                      : "An image applied to your chats"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setChatBgModal(false)}
                className="rounded-lg p-1.5 hover:bg-surface-muted/50"
              >
                <X className="h-5 w-5 text-ink-tertiary" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              {chatBackground ? (
                <div className="relative aspect-video overflow-hidden rounded-xl border border-line">
                  <img
                    src={chatBackground}
                    alt="Chat background"
                    className="h-full w-full object-cover"
                  />
                  <button
                    onClick={handleRemoveChatBg}
                    className="absolute start-2 top-2 flex items-center gap-1 rounded-lg bg-danger px-3 py-1.5 text-xs font-bold text-on-brand shadow-lg transition hover:bg-danger/90"
                  >
                    <Trash2 className="h-3.5 w-3.5" />{" "}
                    {isAr ? "إزالة" : "Remove"}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border-2 border-dashed border-line p-8 text-center">
                  <ImageIcon className="mx-auto h-10 w-10 text-ink-muted" />
                  <p className="mt-2 text-sm text-ink-tertiary">
                    {isAr ? "لا توجد خلفية مخصصة" : "No custom background"}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {isAr
                      ? "اختر صورة (يُضغط تلقائياً حتى 200KB)"
                      : "Choose an image (auto-compressed to 200KB)"}
                  </p>
                </div>
              )}
              <input
                ref={chatBgInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleChatBgUpload}
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setChatBgModal(false)}
                  className="flex-1"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button
                  onClick={() => chatBgInputRef.current?.click()}
                  disabled={chatBgUploading}
                  className="flex-1 rounded-xl bg-warning text-on-brand hover:bg-warning/90"
                >
                  {chatBgUploading ? (
                    <>
                      <Loader2 className="me-2 h-4 w-4 animate-spin" />{" "}
                      {isAr ? "جارٍ المعالجة..." : "Processing..."}
                    </>
                  ) : (
                    <>
                      <Upload className="me-2 h-4 w-4" />{" "}
                      {isAr ? "رفع صورة" : "Upload image"}
                    </>
                  )}
                </Button>
              </div>
              <p className="text-center text-[10px] text-ink-muted">
                {isAr
                  ? "الحد الأقصى 200KB بعد الضغط — يُطبَّق على `/portal/messages` و `/app/messages`"
                  : "Max 200KB after compression — applies to `/portal/messages` and `/app/messages`"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
