"use client";
import { useEffect, useState } from "react";
import { Download, Share, Plus, X } from "lucide-react";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isIOS(): boolean {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1;
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  return (navigator as any).standalone === true;
}

function isSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent;
  return /Safari/.test(ua) && !/Chrome|CriOS|Edg/.test(ua);
}

export function InstallAppButton({ variant }: { variant?: "compact" | "full" }) {
  const [prompt, setPrompt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (isStandalone()) { setInstalled(true); return; }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BIPEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!mounted || installed) return null;

  const canPrompt = !!prompt;
  const showIOSManual = isIOS() && isSafari() && !canPrompt;

  if (!canPrompt && !showIOSManual) return null;

  async function handleClick() {
    if (prompt) {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setPrompt(null);
      return;
    }
    if (showIOSManual) setIosHelp(true);
  }

  if (variant === "compact") {
    return (
      <button
        onClick={handleClick}
        className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
        title="تثبيت التطبيق"
      >
        <Download className="h-3.5 w-3.5" />
        تثبيت
      </button>
    );
  }

  return (
    <>
      <button
        onClick={handleClick}
        className="flex w-full items-center gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-l from-emerald-50 to-white p-4 text-right transition hover:border-emerald-400 hover:shadow-md dark:border-emerald-900/50 dark:from-emerald-900/20 dark:to-slate-900"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Download className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white">تثبيت التطبيق</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">تجربة أسرع، إشعارات فورية، ووصول بدون متصفح</p>
        </div>
      </button>

      {iosHelp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setIosHelp(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">تثبيت التطبيق</h2>
              <button
                onClick={() => setIosHelp(false)}
                className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              على iPhone / iPad — خطوتان فقط:
            </p>
            <ol className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">1</span>
                <span>اضغط زر المشاركة <Share className="inline h-4 w-4 text-emerald-600" /> في شريط Safari</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">2</span>
                <span>اختر <Plus className="inline h-4 w-4 text-emerald-600" /> «إضافة إلى الشاشة الرئيسية»</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
