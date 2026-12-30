"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Bell,
  TrendingUp,
  CheckCircle,
  ArrowRightLeft,
  FileText,
  FileSearch,
  Settings,
  FolderOpen,
  MessageSquare,
  ShieldCheck,
  HelpCircle,
  Settings2,
  CreditCard,
  KeyRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLiveData } from "@/lib/use-live-data";
import { usePreferences } from "@/lib/preferences-context";

const items = [
  {
    href: "/app/dashboard",
    label: "لوحة التحكم",
    labelEn: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/app/investors",
    label: "المستثمرون",
    labelEn: "Investors",
    icon: Users,
    badgeKey: "investors",
  },
  {
    href: "/app/account-recovery",
    label: "إدارة روابط استعادة الحساب",
    labelEn: "Account Recovery Links",
    icon: KeyRound,
  },
  {
    href: "/app/kyc",
    label: "التحقق من الهوية",
    labelEn: "Identity Verification",
    icon: ShieldCheck,
    badgeKey: "kyc",
  },
  {
    href: "/app/account-verification",
    label: "طلبات توثيق الحساب",
    labelEn: "Account Verification Requests",
    icon: ShieldCheck,
  },
  {
    href: "/app/profits",
    label: "الأرباح",
    labelEn: "Profits",
    icon: TrendingUp,
  },
  {
    href: "/app/approvals",
    label: "الموافقات",
    labelEn: "Approvals",
    icon: CheckCircle,
    badgeKey: "approvals",
  },
  {
    href: "/app/bank-accounts",
    label: "حسابات الإيداع البنكية",
    labelEn: "Deposit Bank Accounts",
    icon: CreditCard,
  },
  {
    href: "/app/transactions",
    label: "الحركات",
    labelEn: "Transactions",
    icon: ArrowRightLeft,
  },
  {
    href: "/app/documents",
    label: "المستندات",
    labelEn: "Documents",
    icon: FolderOpen,
  },
  {
    href: "/app/messages",
    label: "الرسائل",
    labelEn: "Messages",
    icon: MessageSquare,
    badgeKey: "messages",
  },
  {
    href: "/app/reports",
    label: "التقارير",
    labelEn: "Reports",
    icon: FileText,
  },
  {
    href: "/app/audit-log",
    label: "سجل التدقيق",
    labelEn: "Audit Log",
    icon: FileSearch,
  },
  {
    href: "/app/settings",
    label: "الإعدادات",
    labelEn: "Settings",
    icon: Settings,
  },
  {
    href: "/app/notifications",
    label: "الإشعارات",
    labelEn: "Notifications",
    icon: Bell,
    badgeKey: "notifications",
  },
  {
    href: "/app/settings?section=account",
    label: "الملف الشخصي",
    labelEn: "Profile",
    icon: Settings,
  },
  {
    href: "/app/settings?section=help",
    label: "المساعدة والدعم",
    labelEn: "Help & Support",
    icon: HelpCircle,
  },
  {
    href: "/app/settings?section=advanced",
    label: "خيارات متقدمة",
    labelEn: "Advanced Options",
    icon: Settings2,
  },
];

export function Sidebar({
  isMobile,
  onNavigate,
  permissions,
}: {
  isMobile?: boolean;
  onNavigate?: () => void;
  permissions?: Record<string, Record<string, boolean>>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [profile, setProfile] = useState<{ name?: string; email?: string; accountId?: string; avatar?: string | null; coverImage?: string | null }>({});
  const { language } = usePreferences();

  const isArabic = language === "ar";
  const currentSection = searchParams.get("section");

  const { data: reqData } = useLiveData<{ requests: any[] }>(
    "/api/requests",
    30000,
  );

  const { data: invData } = useLiveData<{ pendingSignups: any[] }>(
    "/api/investors",
    30000,
  );

  const { data: chatData } = useLiveData<{ messages: any[] }>(
    "/api/chat",
    30000,
  );

  const { data: kycData } = useLiveData<{ kycDocuments: any[] }>(
    "/api/kyc",
    30000,
  );

  const { data: notifData } = useLiveData<{ unreadCount: number }>(
    "/api/notifications?limit=30",
    2000,
  );



  useEffect(() => {
    setMounted(true);
    let cancelled = false;
    const loadProfile = async () => {
      try {
        const response = await fetch("/api/portal/profile", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled && data?.investor) setProfile(data.investor);
      } catch { /* Sidebar remains usable without profile metadata. */ }
    };
    void loadProfile();
    window.addEventListener("avatarUpdated", loadProfile);
    window.addEventListener("coverUpdated", loadProfile);
    return () => {
      cancelled = true;
      window.removeEventListener("avatarUpdated", loadProfile);
      window.removeEventListener("coverUpdated", loadProfile);
    };
  }, []);

  const counts = useMemo(
    () => ({
      approvals: (reqData?.requests || []).filter(
        (r: any) => r.status === "pending",
      ).length,

      investors: (invData?.pendingSignups || []).length,

      messages: (chatData?.messages || []).filter(
        (m: any) => m.senderRole === "investor" && !m.readByManager,
      ).length,

      kyc: (kycData?.kycDocuments || []).filter(
        (k: any) => k.status === "pending",
      ).length,
      notifications: Number.isFinite(notifData?.unreadCount) ? Number(notifData?.unreadCount) : 0,
    }),
    [reqData, invData, chatData, kycData, notifData],
  );

  if (!mounted) return null;

  const moduleForPath: Record<string, string> = {
    "/app/dashboard": "dashboard",
    "/app/investors": "investors",
    "/app/kyc": "kyc",
    "/app/account-verification": "investors",
    "/app/profits": "profits",
    "/app/approvals": "requests",
    "/app/bank-accounts": "bankAccounts",
    "/app/transactions": "transactions",
    "/app/documents": "documents",
    "/app/messages": "messages",
    "/app/reports": "reports",
    "/app/audit-log": "auditLog",
    "/app/settings": "settings",
    "/app/account-recovery": "accountRecovery",
  };

  const visibleItems = items.filter(
    (it) =>
      permissions?.[
        moduleForPath[it.href.split("?")[0]] || "settings"
      ]?.access === true,
  );

  return (
    <aside
      className={cn(
        "flex flex-col bg-slate-900",
        isMobile
          ? "h-full w-full p-2"
          : "hidden w-64 shrink-0 p-4 md:flex",
      )}
    >
      {!isMobile && (
        <Link
          href="/app/dashboard"
          onClick={onNavigate}
          className="mb-6 flex items-center gap-2 px-2"
        >
          <div className="h-8 w-8 rounded-lg bg-brand-600" />
        </Link>
      )}

      <Link href="/app/settings" onClick={onNavigate} className="relative mb-4 block overflow-hidden rounded-2xl border border-white/10 bg-slate-800">
        <div className="absolute inset-0 bg-cover bg-center opacity-50" style={profile.coverImage ? { backgroundImage: `linear-gradient(0deg,rgba(4,57,45,.92),rgba(4,57,45,.2)),url(${profile.coverImage})` } : { backgroundImage: "linear-gradient(135deg,rgb(var(--brand-800)),rgb(var(--neutral-900)))" }} />
        <div className="relative p-3 text-white">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white/70 bg-brand-600">
              {profile.avatar ? <img src={profile.avatar} alt="الصورة الشخصية" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center font-bold">{(profile.name || "م").charAt(0)}</div>}
            </div>
            <div className="min-w-0"><p className="truncate text-sm font-bold">{profile.name || (isArabic ? "مدير النظام" : "System Manager")}</p><p className="truncate text-[10px] text-slate-200">{isArabic ? "الملف الشخصي" : "Profile"}</p></div>
          </div>
          {profile.email && <p className="mt-2 truncate text-[10px] text-slate-200" dir="ltr">{profile.email}</p>}
          {profile.accountId && <p className="mt-1 truncate text-[10px] text-slate-100" dir="ltr">ID: {profile.accountId}</p>}
        </div>
      </Link>

      <nav className="flex flex-col gap-1">
        {visibleItems.map((it) => {
          const [pathPart, queryPart] = it.href.split("?");

          const sectionParam = queryPart
            ? new URLSearchParams(queryPart).get("section")
            : null;

          let active = false;

          if (sectionParam) {
            active =
              pathname === pathPart && currentSection === sectionParam;
          } else if (pathPart === "/app/settings") {
            active =
              pathname === pathPart &&
              !["help", "advanced"].includes(currentSection || "");
          } else {
            active =
              pathname === pathPart ||
              pathname.startsWith(pathPart + "/");
          }

          const badgeCount =
            it.badgeKey === "approvals"
              ? counts.approvals
              : it.badgeKey === "investors"
                ? counts.investors
                : it.badgeKey === "messages"
                  ? counts.messages
                  : it.badgeKey === "kyc"
                    ? counts.kyc
                    : 0;

          return (
            <Link
              key={it.href}
              href={it.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition",
                active
                  ? "bg-brand-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white",
              )}
            >
              <span className="flex items-center gap-3">
                <it.icon className="h-4 w-4 shrink-0" />
                {isArabic ? it.label : it.labelEn}
              </span>

              {badgeCount > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  {badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}