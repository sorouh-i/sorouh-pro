"use client";

import "@/lib/sync-bus";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Loader2,
  TrendingUp,
  Shield,
  FileText,
  MessageSquare,
  Info,
  XCircle,
  FileCheck2,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

/* =========================
   الأيقونات والتصنيفات
   ========================= */

const tabs = [
  { key: "all", labelAr: "الكل", labelEn: "All", icon: Bell },
  { key: "financial", labelAr: "مالية", labelEn: "Financial", icon: TrendingUp },
  { key: "security", labelAr: "أمان", labelEn: "Security", icon: Shield },
  { key: "document", labelAr: "مستندات", labelEn: "Documents", icon: FileText },
  { key: "system", labelAr: "نظام", labelEn: "System", icon: MessageSquare },
] as const;

const categoryStyles: Record<
  string,
  { wrap: string; icon: any }
> = {
  financial: {
    wrap: "bg-emerald-500/15 text-emerald-400 border-emerald-400/25",
    icon: FileCheck2,
  },
  security: {
    wrap: "bg-blue-500/15 text-blue-400 border-blue-400/25",
    icon: Info,
  },
  document: {
    wrap: "bg-emerald-500/15 text-emerald-400 border-emerald-400/25",
    icon: FileCheck2,
  },
  system: {
    wrap: "bg-violet-500/15 text-violet-400 border-violet-400/25",
    icon: XCircle,
  },
};

/* =========================
   تجميع الإشعارات
   ========================= */

type GroupedNotification = {
  id: string;
  allIds: string[];
  count: number;
  category: string;
  type: string;
  title: string;
  description: string;
  href: string;
  createdAt: string;
  read: boolean;
};

function groupNotifications(list: any[]): GroupedNotification[] {
  const groups = new Map<string, any[]>();

  for (const n of list) {
    const hour = (n.createdAt || "").slice(0, 13);
    const key = `${n.type}|${n.title}|${n.description}|${hour}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(n);
  }

  const result: GroupedNotification[] = [];
  groups.forEach((group) => {
    const sorted = [...group].sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );
    const latest = sorted[0];
    result.push({
      id: latest.id,
      allIds: sorted.map((n) => n.id),
      count: sorted.length,
      category: latest.category,
      type: latest.type,
      title: latest.title,
      description: latest.description,
      href: latest.href,
      createdAt: latest.createdAt,
      read: sorted.every((n) => n.read),
    });
  });

  return result.sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || "")
  );
}

/* =========================
   مجموعات الزمن
   ========================= */

type TimeGroup = "today" | "yesterday" | "week" | "older";

function getTimeGroup(iso: string): TimeGroup {
  const t = new Date(iso || 0).getTime();
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  if (t >= todayStart) return "today";
  if (t >= todayStart - 86_400_000) return "yesterday";
  if (t >= todayStart - 7 * 86_400_000) return "week";
  return "older";
}

const TIME_LABELS: Record<
  TimeGroup,
  { ar: string; en: string }
> = {
  today: { ar: "اليوم", en: "Today" },
  yesterday: { ar: "أمس", en: "Yesterday" },
  week: { ar: "هذا الأسبوع", en: "This week" },
  older: { ar: "أقدم", en: "Older" },
};

function formatArabicRelative(iso: string) {
  const t = new Date(iso || 0).getTime();
  if (Number.isNaN(t)) return "";

  const diff = Math.max(0, Date.now() - t);
  const sec = Math.floor(diff / 1000);

  if (sec < 60) return "الآن";

  const min = Math.floor(sec / 60);
  if (min < 60) {
    if (min === 1) return "قبل دقيقة";
    if (min === 2) return "قبل دقيقتين";
    if (min >= 3 && min <= 10) return `قبل ${min} دقائق`;
    return `قبل ${min} دقيقة`;
  }

  const hr = Math.floor(min / 60);
  if (hr < 24) {
    if (hr === 1) return "قبل ساعة";
    if (hr === 2) return "قبل ساعتين";
    if (hr >= 3 && hr <= 10) return `قبل ${hr} ساعات`;
    return `قبل ${hr} ساعة`;
  }

  const d = Math.floor(hr / 24);
  if (d < 7) {
    if (d === 1) return "قبل يوم";
    if (d === 2) return "قبل يومين";
    if (d >= 3 && d <= 10) return `قبل ${d} أيام`;
    return `قبل ${d} يوماً`;
  }

  return new Date(iso).toLocaleDateString("ar-SA", {
    month: "short",
    day: "numeric",
  });
}

function formatRelativeLocal(iso: string, isAr: boolean) {
  if (isAr) return formatArabicRelative(iso);

  const t = new Date(iso || 0).getTime();
  const diff = Date.now() - t;
  const sec = Math.floor(diff / 1000);

  if (sec < 60) return "Just now";

  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;

  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;

  const d = Math.floor(hr / 24);
  if (d < 7) return `${d}d ago`;

  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/* =========================
   الصفحة
   ========================= */

export default function NotificationsPage() {
  const router = useRouter();
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const [limit, setLimit] = useState(50);
  const {
    data,
    loading,
    lastSync,
    error: loadError,
    reload,
  } = useLiveData<any>(`/api/notifications?limit=${limit}`, 2000);

  const lastDataRef = useRef<any>(null);
  useEffect(() => {
    if (data) lastDataRef.current = data;
  }, [data]);
  const displayData = data ?? lastDataRef.current;

  const [tab, setTab] = useState("all");
  const [markingAll, setMarkingAll] = useState(false);
  const [optimisticRead, setOptimisticRead] = useState<Set<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  const rawNotifications = displayData?.notifications || [];

  const grouped = useMemo(() => {
    const g = groupNotifications(rawNotifications);
    return g.map((n) => ({
      ...n,
      read: n.read || optimisticRead.has(n.id),
    }));
  }, [rawNotifications, optimisticRead]);

  const filtered = useMemo(() => {
    if (tab === "all") return grouped;
    return grouped.filter((n) => n.category === tab);
  }, [grouped, tab]);

  const uniqueUnread = grouped.filter((n) => !n.read).length;

  const groupedCounts = useMemo(() => {
    const counts = { financial: 0, security: 0, document: 0, system: 0 } as Record<
      string,
      number
    >;
    grouped.forEach((n) => {
      if (!n.read) counts[n.category] = (counts[n.category] || 0) + 1;
    });
    return counts;
  }, [grouped]);

  async function markAllAsRead() {
    setMarkingAll(true);
    setActionError(null);
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ markAll: true }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok !== true)
        throw new Error(
          result.error ||
            (isAr
              ? "تعذر تحديث الإشعارات"
              : "Failed to update notifications")
        );
      setOptimisticRead(new Set(grouped.flatMap((n) => n.allIds)));
      await reload();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : isAr
            ? "تعذر الاتصال بالخادم"
            : "Unable to connect to the server"
      );
    } finally {
      setMarkingAll(false);
    }
  }

  async function markOneRead(ids: string[], primaryId: string) {
    setActionError(null);
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ ids }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok !== true)
        throw new Error(
          result.error ||
            (isAr
              ? "تعذر تحديد الإشعار كمقروء"
              : "Failed to mark notification as read")
        );
      setOptimisticRead((prev) => new Set([...prev, ...ids, primaryId]));
      await reload();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : isAr
            ? "تعذر الاتصال بالخادم"
            : "Unable to connect to the server"
      );
    }
  }

  if (!displayData && loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (!displayData && loadError) {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        className="mx-auto max-w-3xl p-6"
        role="alert"
      >
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
          <p className="font-bold">
            {isAr ? "تعذر تحميل الإشعارات" : "Failed to load notifications"}
          </p>
          <p className="mt-2 text-rose-300/80">{loadError}</p>
          <button
            type="button"
            onClick={() => void reload()}
            className="mt-3 rounded-lg bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700"
          >
            {isAr ? "إعادة المحاولة" : "Try again"}
          </button>
        </div>
      </div>
    );
  }

  if (!displayData) {
    return (
      <div
        dir={isAr ? "rtl" : "ltr"}
        className="mx-auto max-w-3xl p-6 text-sm text-slate-400"
      >
        {isAr
          ? "لا توجد استجابة من خدمة الإشعارات. أعد المحاولة."
          : "No response from the notifications service. Please try again."}
      </div>
    );
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="sorouh-investor-page sorouh-notifications-page min-h-screen bg-surface pb-24 text-ink"
    >
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.10),transparent_35%)]" />

      <div className="relative mx-auto max-w-5xl space-y-5 px-4 pt-4">
        {/* عنوان الصفحة */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">
              {isAr ? "الإشعارات" : "Notifications"}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {uniqueUnread > 0
                ? isAr
                  ? `لديك ${uniqueUnread} إشعار غير مقروء`
                  : `You have ${uniqueUnread} unread notification(s)`
                : isAr
                  ? "لا توجد إشعارات غير مقروءة"
                  : "No unread notifications"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <LiveSyncIndicator lastSync={lastSync} />

            {uniqueUnread > 0 && (
              <button
                onClick={markAllAsRead}
                disabled={markingAll}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/15 disabled:opacity-50"
              >
                {markingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" />
                )}
                {isAr ? "تحديد الكل كمقروء" : "Mark all as read"}
              </button>
            )}
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="shrink-0 rounded-md p-1 text-rose-200 hover:bg-rose-500/20"
              aria-label={isAr ? "إغلاق التنبيه" : "Close alert"}
            >
              ×
            </button>
          </div>
        )}

        {/* تبويبات - بدون كلاس sorouh-notification-tabs لمنع تعارض CSS العام */}
        <div className="flex w-full items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            const count =
              t.key === "all" ? uniqueUnread : groupedCounts[t.key] || 0;
            const label = isAr ? t.labelAr : t.labelEn;

            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                style={{
                  color: active ? "#ffffff" : "#334155",
                  backgroundColor: active ? "#0A362B" : "#ffffff",
                  borderColor: active ? "#0A362B" : "#cbd5e1",
                }}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition",
                  active ? "shadow-md" : "hover:border-[#0A362B]/50"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
                {count > 0 && (
                  <span
                    style={{
                      backgroundColor: active ? "#ffffff" : "#0A362B",
                      color: active ? "#0A362B" : "#ffffff",
                    }}
                    className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold leading-none"
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* القائمة */}
        {filtered.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/[0.04]">
              <Bell className="h-10 w-10 text-slate-600" />
            </div>
            <h3 className="mb-2 text-lg font-bold text-ink">
              {isAr ? "لا توجد إشعارات" : "No notifications"}
            </h3>
            <p className="max-w-xs text-sm text-slate-400">
              {tab === "all"
                ? isAr
                  ? "ليس لديك أي إشعارات في الوقت الحالي. سنقوم بتنبيهك عند حدوث أي جديد."
                  : "You have no notifications at the moment. We will notify you when something new happens."
                : isAr
                  ? "لا توجد إشعارات في هذا التصنيف حالياً."
                  : "No notifications in this category yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((n, idx) => {
              const style =
                categoryStyles[n.category] || categoryStyles.system;
              const Icon = style.icon;

              const timeGroup = getTimeGroup(n.createdAt);
              const prevGroup =
                idx > 0 ? getTimeGroup(filtered[idx - 1].createdAt) : null;
              const showHeader = timeGroup !== prevGroup;

              return (
                <Fragment key={n.id}>
                  {showHeader && (
                    <h2 className="pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      {isAr
                        ? TIME_LABELS[timeGroup].ar
                        : TIME_LABELS[timeGroup].en}
                    </h2>
                  )}

                  <Link
                    href={n.href || "#"}
                    onClick={async (e) => {
                      if (n.read) return;
                      e.preventDefault();
                      await markOneRead(n.allIds, n.id);
                      if (n.href && n.href !== "#") router.push(n.href);
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20",
                      n.read
                        ? "border-line bg-surface-panel"
                        : "border-line bg-surface-subtle"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border",
                        style.wrap
                      )}
                    >
                      <Icon className="h-6 w-6" />
                    </div>

                    <div className="min-w-0 flex-1 text-end">
                      <div className="flex items-center gap-2">
                        {!n.read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                        )}
                        <p
                          className={cn(
                            "truncate text-sm font-bold",
                            n.read ? "text-ink-tertiary" : "text-ink"
                          )}
                        >
                          {n.title}
                        </p>
                        {n.count > 1 && (
                          <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                            ×{n.count}
                          </span>
                        )}
                      </div>

                      <p
                        className={cn(
                          "mt-1 line-clamp-2 text-xs",
                          n.read ? "text-slate-500" : "text-slate-400"
                        )}
                      >
                        {n.description}
                      </p>
                    </div>

                    <time
                      dateTime={n.createdAt}
                      title={new Date(n.createdAt).toLocaleString(locale, {
                        dateStyle: "full",
                        timeStyle: "long",
                      })}
                      className="shrink-0 whitespace-nowrap text-[11px] font-medium text-slate-500"
                    >
                      {formatRelativeLocal(n.createdAt, isAr)}
                    </time>
                  </Link>
                </Fragment>
              );
            })}
          </div>
        )}

        {displayData?.hasMore && (
          <div className="flex justify-center pt-4">
            <button
              type="button"
              onClick={() => setLimit((l) => Math.min(500, l + 50))}
              disabled={loading}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-6 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/[0.07] disabled:opacity-50"
            >
              {loading
                ? isAr
                  ? "جارٍ التحميل..."
                  : "Loading..."
                : isAr
                  ? `تحميل المزيد (${displayData.totalCount} من ${displayData.totalAll})`
                  : `Load more (${displayData.totalCount} of ${displayData.totalAll})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
