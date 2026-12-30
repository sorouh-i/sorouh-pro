"use client";

import "@/lib/sync-bus";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bell, X, Clock, UserPlus } from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { formatRelative } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [optimisticRead, setOptimisticRead] = useState<Set<string>>(new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 16 });
  const { data: notifData, reload: reloadNotifications } = useLiveData<{ notifications: any[]; unreadCount: number }>("/api/notifications?limit=30", 2000);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Keep the notification dropdown inside the visible browser viewport.
  useEffect(() => {
    if (!open) return;

    function updateDropdownPosition() {
      const button = buttonRef.current;
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const dropdownWidth = Math.min(320, viewportWidth - 32);
      const dropdownHeight = Math.min(480, viewportHeight - 32);

      const left = Math.max(
        16,
        Math.min(rect.right - dropdownWidth, viewportWidth - dropdownWidth - 16)
      );

      const top = Math.max(
        16,
        Math.min(rect.bottom + 8, viewportHeight - dropdownHeight - 16)
      );

      setDropdownPosition({ top, left });
    }

    updateDropdownPosition();
    window.addEventListener("resize", updateDropdownPosition);
    window.addEventListener("scroll", updateDropdownPosition, true);

    return () => {
      window.removeEventListener("resize", updateDropdownPosition);
      window.removeEventListener("scroll", updateDropdownPosition, true);
    };
  }, [open]);

  // بمجرد تأكيد الخادم أن الإشعار مقروء، لا حاجة لبقائه في optimisticRead.
  useEffect(() => {
    if (!notifData) return;
    const serverRead = new Set<string>();
    (notifData.notifications || []).forEach(function (n: any) { if (n.read) serverRead.add(n.id); });
    if (serverRead.size === 0) return;
    setOptimisticRead(function (prev) {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      prev.forEach(function (id) { if (!serverRead.has(id)) next.add(id); });
      return next.size === prev.size ? prev : next;
    });
  }, [notifData]);

  const notifications = (notifData?.notifications || []).filter(function (n: any) { return !n.read && !optimisticRead.has(n.id); });
  const totalCount = notifications.length;

  async function markNotificationRead(notification: any) {
    if (notification?.read || optimisticRead.has(notification.id)) return;
    setOptimisticRead((prev) => new Set([...prev, notification.id]));
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ ids: [notification.id] }),
        keepalive: true,
      });
      if (response.ok) await reloadNotifications();
    } catch { /* the notification remains unread and will be retried on the next open */ }
  }

  async function markAllAsRead() {
    if (markingAll || totalCount === 0) return;
    setMarkingAll(true);
    try {
      const ids = notifications.map(function (n: any) { return n.id; });
      setOptimisticRead(function (prev) { return new Set([...prev, ...ids]); });
      const r = await fetch("/api/notifications", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ markAll: true }),
        keepalive: true,
      });
      if (r.ok) await reloadNotifications();
    } catch { /* keep items unread */ } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        ref={buttonRef}
        onClick={() => setOpen(!open)}
        className="relative rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
        aria-label="الإشعارات"
      >
        <Bell className="h-5 w-5" />
        {totalCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm">
            {totalCount > 9 ? "9+" : totalCount}
          </span>
        )}
      </button>

      {open && (
        <div style={{ position: "fixed", top: dropdownPosition.top, left: dropdownPosition.left, width: "min(20rem, calc(100vw - 2rem))", maxHeight: "calc(100vh - 2rem)" }} className="z-50 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 px-4 py-3">
            <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white">الإشعارات</h3>
                {totalCount > 0 && (
                  <button onClick={markAllAsRead} disabled={markingAll} className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-900/30 dark:text-emerald-400">
                    {markingAll ? "..." : "تحديد الكل"}
                  </button>
                )}
              </div>
            <button onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-700">
              <X className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            </button>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {/* System Notifications */}
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                <Bell className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">لا توجد إشعارات غير مقروءة</p>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">ستصلك هنا عند حدوث أي جديد</p>
              </div>
            ) : (
              notifications.map((n: any) => (
                <Link
                  key={n.id}
                  href={n.href || "#"}
                  onClick={() => { setOpen(false); void markNotificationRead(n); }}
                  className="block border-b border-slate-50 dark:border-slate-700 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 last:border-0"
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      "rounded-full p-1.5",
                      n.type === "request" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400" :
                      n.type === "signup" ? "bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-400" :
                      "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
                    )}>
                      {n.type === "request" ? <Clock className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{n.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{n.description}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{formatRelative(n.createdAt)}</p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
          <div className="border-t border-slate-100 dark:border-slate-700 px-4 py-2">
            <Link
              href="/app/notifications"
              onClick={() => setOpen(false)}
              className="block text-center text-xs font-bold text-emerald-600 transition hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              عرض كل الإشعارات ←
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
