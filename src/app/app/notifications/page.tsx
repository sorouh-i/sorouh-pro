"use client";

import "@/lib/sync-bus";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell, CheckCheck, Loader2, TrendingUp, Shield, FileText, MessageSquare,
  ChevronLeft, ChevronRight, ArrowRight, ArrowLeft, AlertCircle,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/lib/preferences-context";

const dict = {
  ar: {
    title: "الإشعارات",
    subtitleUnread: "لديك {n} إشعار غير مقروء",
    subtitleAllRead: "لا توجد إشعارات غير مقروءة",
    markAll: "تحديد الكل كمقروء",
    markOne: "تحديد كمقروء",
    view: "عرض",
    close: "إغلاق",

    tabAll: "الكل",
    tabFinancial: "مالية",
    tabSecurity: "أمان",
    tabDocument: "مستندات",
    tabSystem: "نظام",

    today: "اليوم",
    yesterday: "أمس",
    week: "هذا الأسبوع",
    older: "أقدم",

    relNow: "الآن",
    relMinutes: "منذ {n} دقيقة",
    relHours: "منذ {n} ساعة",
    relDays: "منذ {n} يوم",

    emptyTitle: "لا توجد إشعارات",
    emptyAll: "ليس لديك أي إشعارات في الوقت الحالي. سنقوم بتنبيهك عند حدوث أي جديد.",
    emptyCategory: "لا توجد إشعارات في هذا التصنيف حالياً.",

    loadMore: "تحميل المزيد ({a} من {b})",
    loading: "جارٍ التحميل...",

    errUpdate: "تعذر تحديث الإشعارات",
    errMarkOne: "تعذر تحديد الإشعار",
    errConn: "تعذر الاتصال بالخادم",
  },
  en: {
    title: "Notifications",
    subtitleUnread: "You have {n} unread notification(s)",
    subtitleAllRead: "No unread notifications",
    markAll: "Mark all as read",
    markOne: "Mark as read",
    view: "View",
    close: "Close",

    tabAll: "All",
    tabFinancial: "Financial",
    tabSecurity: "Security",
    tabDocument: "Documents",
    tabSystem: "System",

    today: "Today",
    yesterday: "Yesterday",
    week: "This week",
    older: "Older",

    relNow: "Just now",
    relMinutes: "{n}m ago",
    relHours: "{n}h ago",
    relDays: "{n}d ago",

    emptyTitle: "No notifications",
    emptyAll: "You have no notifications right now. We'll alert you when something new arrives.",
    emptyCategory: "No notifications in this category yet.",

    loadMore: "Load more ({a} of {b})",
    loading: "Loading...",

    errUpdate: "Could not update notifications",
    errMarkOne: "Could not mark notification",
    errConn: "Could not connect to server",
  },
} as const;

const categoryColors: Record<string, string> = {
  financial: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
  security: "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
  document: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
  system: "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300",
};

const categoryIcons: Record<string, typeof TrendingUp> = {
  financial: TrendingUp,
  security: Shield,
  document: FileText,
  system: MessageSquare,
};

type TimeGroup = "today" | "yesterday" | "week" | "older";

function getTimeGroup(iso: string): TimeGroup {
  const t = new Date(iso || 0).getTime();
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (t >= todayStart) return "today";
  if (t >= todayStart - 86_400_000) return "yesterday";
  if (t >= todayStart - 7 * 86_400_000) return "week";
  return "older";
}

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

function formatRelative(iso: string, t: Dict, locale: string): string {
  const ts = new Date(iso || 0).getTime();
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return t.relNow;
  if (m < 60) return t.relMinutes.replace("{n}", String(m));
  const h = Math.floor(m / 60);
  if (h < 24) return t.relHours.replace("{n}", String(h));
  const d = Math.floor(h / 24);
  if (d < 30) return t.relDays.replace("{n}", String(d));
  return new Date(ts).toLocaleDateString(locale, { dateStyle: "medium" });
}

export default function AppNotificationsPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const tabs = useMemo(
    () => [
      { key: "all", label: t.tabAll, icon: Bell },
      { key: "financial", label: t.tabFinancial, icon: TrendingUp },
      { key: "security", label: t.tabSecurity, icon: Shield },
      { key: "document", label: t.tabDocument, icon: FileText },
      { key: "system", label: t.tabSystem, icon: MessageSquare },
    ] as const,
    [t]
  );

  const timeLabels: Record<TimeGroup, string> = {
    today: t.today,
    yesterday: t.yesterday,
    week: t.week,
    older: t.older,
  };

  const [limit, setLimit] = useState(50);
  const { data, loading, lastSync, reload } = useLiveData<any>(
    `/api/notifications?limit=${limit}`,
    2000
  );
  const lastDataRef = useRef<any>(null);
  useEffect(() => {
    if (data) lastDataRef.current = data;
  }, [data]);
  const displayData = data ?? lastDataRef.current;

  const [tab, setTab] = useState<typeof tabs[number]["key"]>("all");
  const [markingAll, setMarkingAll] = useState(false);
  const [optimisticRead, setOptimisticRead] = useState<Set<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  const rawNotifications: any[] = displayData?.notifications || [];
  const merged = useMemo(() => {
    return rawNotifications.map(function (n) {
      return { ...n, read: n.read || optimisticRead.has(n.id) };
    });
  }, [rawNotifications, optimisticRead]);

  const filtered = useMemo(() => {
    if (tab === "all") return merged;
    return merged.filter(function (n) { return n.category === tab; });
  }, [merged, tab]);

  const groupedCounts = useMemo(() => {
    const counts: Record<string, number> = { financial: 0, security: 0, document: 0, system: 0 };
    merged.forEach(function (n) {
      if (!n.read) counts[n.category] = (counts[n.category] || 0) + 1;
    });
    return counts;
  }, [merged]);

  const uniqueUnread = merged.filter(function (n) { return !n.read; }).length;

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
      const result = await response.json().catch(function () { return {}; });
      if (!response.ok || result.ok !== true) throw new Error(result.error || t.errUpdate);
      setOptimisticRead(new Set(merged.map(function (n) { return n.id; })));
      await reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t.errConn);
    } finally {
      setMarkingAll(false);
    }
  }

  async function markOneRead(id: string) {
    setActionError(null);
    setOptimisticRead(function (prev) { return new Set([...prev, id]); });
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ ids: [id] }),
        keepalive: true,
      });
      const result = await response.json().catch(function () { return {}; });
      if (!response.ok || result.ok !== true) throw new Error(result.error || t.errMarkOne);
      await reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t.errConn);
    }
  }

  if (!displayData) {
    return (
      <div className="flex h-64 items-center justify-center" dir={dir}>
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8" dir={dir} lang={language}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href="/app/dashboard"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isAr ? <ChevronLeft className="h-4 w-4 rotate-180" /> : <ChevronLeft className="h-4 w-4" />}
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.title}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {uniqueUnread > 0
              ? t.subtitleUnread.replace("{n}", String(uniqueUnread))
              : t.subtitleAllRead}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LiveSyncIndicator lastSync={lastSync} />
          {uniqueUnread > 0 && (
            <button
              onClick={markAllAsRead}
              disabled={markingAll}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-900/30 dark:text-emerald-400"
            >
              {markingAll ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
              {t.markAll}
            </button>
          )}
        </div>
      </div>

      {/* Error banner */}
      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {actionError}
          </span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="shrink-0 rounded-md p-1 hover:bg-rose-100 dark:hover:bg-rose-900/40"
            aria-label={t.close}
          >
            ×
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
        {tabs.map(function (tb) {
          const Icon = tb.icon;
          const count = tb.key === "all" ? uniqueUnread : (groupedCounts[tb.key] || 0);
          const active = tab === tb.key;
          return (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap border-b-2 px-5 py-3 text-sm font-medium transition-colors",
                active
                  ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              )}
            >
              <Icon className="h-4 w-4" />
              {tb.label}
              {count > 0 && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                    active
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* List or empty */}
      {filtered.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900/50">
            <Bell className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          </div>
          <h3 className="mb-2 text-lg font-bold text-slate-900 dark:text-white">
            {t.emptyTitle}
          </h3>
          <p className="max-w-xs text-sm text-slate-400 dark:text-slate-500">
            {tab === "all" ? t.emptyAll : t.emptyCategory}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(function (n, idx) {
            const Icon = categoryIcons[n.category] || Bell;
            const timeGroup = getTimeGroup(n.createdAt);
            const prevGroup = idx > 0 ? getTimeGroup(filtered[idx - 1].createdAt) : null;
            const showHeader = timeGroup !== prevGroup;
            return (
              <div key={n.id}>
                {showHeader && (
                  <h2 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {timeLabels[timeGroup]}
                  </h2>
                )}
                <div
                  className={cn(
                    "flex items-start gap-4 rounded-2xl border p-4 transition-all hover:shadow-sm",
                    n.read
                      ? "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
                      : "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-900/10"
                  )}
                >
                  <div className={cn("shrink-0 rounded-xl p-2.5", categoryColors[n.category] || categoryColors.system)}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />}
                        <p className={cn("truncate text-sm font-bold", n.read ? "text-slate-700 dark:text-slate-300" : "text-slate-900 dark:text-white")}>
                          {n.title}
                        </p>
                      </div>
                      <time
                        dateTime={n.createdAt}
                        title={new Date(n.createdAt).toLocaleString(dateLocale, { dateStyle: "full", timeStyle: "long" })}
                        className="flex flex-col items-end whitespace-nowrap text-[11px] font-medium text-slate-400"
                      >
                        <span>{formatRelative(n.createdAt, t, dateLocale)}</span>
                        <span className="mt-0.5 text-[10px]">
                          {new Date(n.createdAt).toLocaleString(dateLocale, { dateStyle: "short", timeStyle: "short" })}
                        </span>
                      </time>
                    </div>
                    <p className={cn("mt-1 line-clamp-2 text-xs", n.read ? "text-slate-500" : "text-slate-600 dark:text-slate-400")}>
                      {n.description}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      {n.href && n.href !== "#" && (
                        <Link
                          href={n.href}
                          onClick={function () { if (!n.read) void markOneRead(n.id); }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                        >
                          {t.view}
                          {isAr ? <ArrowLeft className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
                        </Link>
                      )}
                      {!n.read && (
                        <button
                          onClick={function () { void markOneRead(n.id); }}
                          className="text-xs font-medium text-slate-500 transition hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          {t.markOne}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Load more */}
      {displayData?.hasMore && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={() => setLimit((l) => Math.min(500, l + 50))}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {loading
              ? t.loading
              : t.loadMore
                  .replace("{a}", String(displayData.totalCount))
                  .replace("{b}", String(displayData.totalAll))}
          </button>
        </div>
      )}
    </div>
  );
}
