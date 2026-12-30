"use client";
import { useEffect, useState } from "react";

export function LiveSyncIndicator({ lastSync }: { lastSync: Date | null }) {
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    const tick = setInterval(() => {
      if (lastSync) {
        setSecondsAgo(Math.floor((Date.now() - lastSync.getTime()) / 1000));
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [lastSync]);

  // نخفي النص التقني ونضع التوقيت في تلميح (Tooltip) عند وضع الماوس
  const titleText =
    secondsAgo < 3
      ? "متصل الآن"
      : secondsAgo < 60
      ? `آخر مزامنة: قبل ${secondsAgo} ثانية`
      : `آخر مزامنة: قبل ${Math.floor(secondsAgo / 60)} دقيقة`;

  return (
    <div
      title={titleText}
      className="flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 border border-emerald-200 dark:border-emerald-800 cursor-default transition-all hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
    >
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
      </span>
      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">نشط</span>
    </div>
  );
}