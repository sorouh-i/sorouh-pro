"use client";
import { useState, useEffect } from "react";
import { Bug, X, Database, Clock, Server, User, Trash2 } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";
import { getGlobalIntervalMultiplier } from "@/lib/use-live-data";
import { cn } from "@/lib/utils";

type ApiCall = { url: string; ms: number; status: number; at: number };

export function DebugPanel() {
  const { developerMode } = usePreferences();
  const [open, setOpen] = useState(false);
  const [calls, setCalls] = useState<ApiCall[]>([]);
  const [storage, setStorage] = useState<Record<string, string>>({});
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (!developerMode) return;
    // اعتراض fetch
    const originalFetch = window.fetch;
    window.fetch = async (...args: any[]) => {
      const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
      const start = performance.now();
      try {
        const res = await originalFetch(...(args as [any]));
        const ms = Math.round(performance.now() - start);
        if (url.includes("/api/")) {
          setCalls((prev) => [{ url: url.replace(/^https?:\/\/[^/]+/, ""), ms, status: res.status, at: Date.now() }, ...prev].slice(0, 30));
        }
        return res;
      } catch (err) {
        const ms = Math.round(performance.now() - start);
        if (url.includes("/api/")) {
          setCalls((prev) => [{ url: url.replace(/^https?:\/\/[^/]+/, ""), ms, status: 0, at: Date.now() }, ...prev].slice(0, 30));
        }
        throw err;
      }
    };
    return () => { window.fetch = originalFetch; };
  }, [developerMode]);

  useEffect(() => {
    if (!open || !developerMode) return;
    const refresh = () => {
      const s: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) {
          const v = localStorage.getItem(k) || "";
          s[k] = v.length > 80 ? v.slice(0, 80) + "…" : v;
        }
      }
      setStorage(s);
      fetch("/api/auth/status").then(r => r.json()).then(setUser).catch(() => {});
    };
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [open, developerMode]);

  if (!developerMode) return null;

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 left-4 z-[90] rounded-full bg-purple-600 p-3 text-white shadow-lg hover:bg-purple-700"
        title="وضع المطور"
      >
        <Bug className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed bottom-20 left-4 z-[90] w-96 max-h-[70vh] overflow-y-auto rounded-2xl bg-slate-900 text-slate-100 shadow-2xl border border-slate-700 p-4 text-xs font-mono" dir="ltr">
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold text-purple-400 flex items-center gap-2"><Bug className="h-4 w-4" /> Dev Mode</span>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>
          </div>

          <div className="mb-3 space-y-1">
            <div className="flex items-center gap-2"><Server className="h-3 w-3 text-emerald-400" /> <span className="text-slate-400">Polling ×</span><span className="text-emerald-400">{getGlobalIntervalMultiplier()}</span></div>
            <div className="flex items-center gap-2"><User className="h-3 w-3 text-blue-400" /> <span className="text-slate-400">Session:</span><span className="text-blue-400">{user?.status || "?"}</span></div>
            <div className="flex items-center gap-2"><Database className="h-3 w-3 text-amber-400" /> <span className="text-slate-400">Storage:</span><span className="text-amber-400">{Object.keys(storage).length} keys</span></div>
          </div>

          <div className="mb-3">
            <div className="text-purple-400 font-bold mb-1">Recent API calls</div>
            {calls.length === 0 ? <p className="text-slate-500">لا توجد استدعاءات</p> : (
              <div className="space-y-1">
                {calls.slice(0, 10).map((c, i) => (
                  <div key={i} className={cn("flex items-center gap-2 px-2 py-1 rounded", c.status === 200 ? "bg-emerald-900/30" : c.status === 0 ? "bg-red-900/30" : "bg-amber-900/30")}>
                    <Clock className="h-3 w-3 shrink-0" />
                    <span className="text-slate-400 shrink-0">{c.ms}ms</span>
                    <span className="text-slate-300 truncate">{c.url}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mb-3">
            <div className="text-purple-400 font-bold mb-1">localStorage</div>
            <div className="space-y-0.5 max-h-32 overflow-y-auto">
              {Object.entries(storage).map(([k, v]) => (
                <div key={k} className="flex gap-1"><span className="text-cyan-400">{k}:</span> <span className="text-slate-400 truncate">{v}</span></div>
              ))}
            </div>
          </div>

          <button
            onClick={() => setCalls([])}
            className="flex items-center gap-1 text-red-400 hover:text-red-300"
          >
            <Trash2 className="h-3 w-3" /> Clear logs
          </button>
        </div>
      )}
    </>
  );
}