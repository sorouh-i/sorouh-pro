"use client";
import { useState, useMemo } from "react";
import { FileSearch, Lock, Loader2, Search, Download, Filter, ScrollText } from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/lib/preferences-context";
import { cn } from "@/lib/utils";

const dict = {
  ar: {
    title: "سجل التدقيق",
    subtitle: "من فعل ماذا، متى، ولماذا — سجل لا يُمحى.",
    exportCsv: "تصدير CSV",
    loading: "جارٍ التحميل...",

    permanentBanner: "هذا السجل دائم ولا يمكن تعديله أو حذفه. أي إجراء يُضاف تلقائياً.",

    searchPlaceholder: "ابحث بالمنفّذ أو الإجراء أو التفاصيل...",
    filterAll: "كل الإجراءات",
    filterOther: "أخرى",

    thActor: "المنفّذ",
    thAction: "الإجراء",
    thEntity: "الكيان",
    thDetails: "التفاصيل",
    thDateTime: "التاريخ والوقت",

    roleManager: "مدير",
    roleSystem: "نظام",
    roleOther: "أخرى",

    noMatch: "لا توجد سجلات مطابقة.",
    appendOnly: "سجل التدقيق غير قابل للحذف أو التعديل (Append-only).",

    csvDate: "التاريخ",
    csvActor: "المنفّذ",
    csvRole: "الدور",
    csvAction: "الإجراء",
    csvEntity: "الكيان",
    csvDetails: "التفاصيل",
  },
  en: {
    title: "Audit log",
    subtitle: "Who did what, when, and why — an uneraseable record.",
    exportCsv: "Export CSV",
    loading: "Loading...",

    permanentBanner: "This log is permanent and cannot be edited or deleted. Every action is appended automatically.",

    searchPlaceholder: "Search by actor, action, or details...",
    filterAll: "All actions",
    filterOther: "Other",

    thActor: "Actor",
    thAction: "Action",
    thEntity: "Entity",
    thDetails: "Details",
    thDateTime: "Date & time",

    roleManager: "Manager",
    roleSystem: "System",
    roleOther: "Other",

    noMatch: "No matching records.",
    appendOnly: "Audit log is immutable (append-only).",

    csvDate: "Date",
    csvActor: "Actor",
    csvRole: "Role",
    csvAction: "Action",
    csvEntity: "Entity",
    csvDetails: "Details",
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

// Colors are matched on action text; support both Arabic and English fragments.
const actionColorKeys: { key: string; cls: string }[] = [
  { key: "إضافة ربح", cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-900/50" },
  { key: "Add profit", cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-900/50" },
  { key: "موافقة", cls: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900/50" },
  { key: "Approve", cls: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900/50" },
  { key: "رفض", cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-900/50" },
  { key: "Reject", cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-900/50" },
  { key: "تنفيذ", cls: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-400 dark:border-indigo-900/50" },
  { key: "Execute", cls: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-400 dark:border-indigo-900/50" },
];

function getActionColor(action: string): string {
  for (const { key, cls } of actionColorKeys) {
    if (action.includes(key)) return cls;
  }
  return "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600";
}

export default function AuditLogPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const roleLabel: Record<string, string> = {
    manager: t.roleManager,
    system: t.roleSystem,
  };

  const { data, loading, lastSync } = useLiveData<{ auditLog: any[] }>("/api/audit-log", 60000);
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");

  const auditLog = data?.auditLog || [];

  const uniqueActions = useMemo(() => {
    const set = new Set<string>();
    auditLog.forEach((a: any) => {
      const cat = a.action?.split(" ")[0] || t.filterOther;
      set.add(cat);
    });
    return Array.from(set);
  }, [auditLog, t]);

  const filtered = useMemo(() => {
    return auditLog.filter((a: any) => {
      const q = query.trim().toLowerCase();
      const matchQ =
        !q ||
        (a.actor || "").toLowerCase().includes(q) ||
        (a.action || "").toLowerCase().includes(q) ||
        (a.entityName || "").toLowerCase().includes(q) ||
        (a.details || "").toLowerCase().includes(q);
      const matchA = actionFilter === "all" || (a.action || "").startsWith(actionFilter);
      return matchQ && matchA;
    });
  }, [auditLog, query, actionFilter]);

  function exportCSV() {
    const header = [t.csvDate, t.csvActor, t.csvRole, t.csvAction, t.csvEntity, t.csvDetails];
    const rows = filtered.map((a: any) => [
      new Date(a.timestamp).toLocaleString(dateLocale),
      a.actor || "",
      roleLabel[a.actorRole] || a.actorRole,
      a.action || "",
      a.entityName || "",
      (a.details || "").replace(/,/g, "،"),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center" dir={dir}>
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6" dir={dir} lang={language}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <ScrollText className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.title}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <LiveSyncIndicator lastSync={lastSync} />
          <Button variant="outline" size="sm" onClick={exportCSV} disabled={filtered.length === 0}>
            <Download className="h-4 w-4" /> {t.exportCsv}
          </Button>
        </div>
      </div>

      {/* Permanent banner */}
      <div className="flex items-start gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t.permanentBanner}</span>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className={cn("pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400", isAr ? "right-3" : "left-3")} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={cn(
              "w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm shadow-sm transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white",
              isAr ? "pr-10 pl-3" : "pl-10 pr-3"
            )}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">{t.filterAll}</option>
            {uniqueActions.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
              <tr className="border-b border-slate-100 dark:border-slate-700">
                <th className="px-4 py-3 text-start font-medium">{t.thActor}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thAction}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thEntity}</th>
                <th className="px-4 py-3 text-start font-medium">{t.thDetails}</th>
                <th className="px-4 py-3 text-end font-medium">{t.thDateTime}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filtered.map((a: any) => (
                <tr key={a.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {a.actor || "—"}
                      </span>
                      <span
                        className={cn(
                          "inline-block rounded-full px-2 py-0.5 text-[11px] font-medium",
                          a.actorRole === "manager"
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                        )}
                      >
                        {roleLabel[a.actorRole] || a.actorRole}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-block rounded-full border px-2 py-0.5 text-xs font-medium",
                        getActionColor(a.action || "")
                      )}
                    >
                      {a.action}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-300">
                    {a.entityName || "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {a.details || "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-end text-xs text-slate-500 dark:text-slate-400">
                    {new Date(a.timestamp).toLocaleString(dateLocale, { dateStyle: "short", timeStyle: "short" })}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
                      <FileSearch className="h-6 w-6 text-slate-400" />
                    </div>
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t.noMatch}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer note */}
      <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
        <FileSearch className="h-3 w-3" />
        {t.appendOnly}
      </div>
    </div>
  );
}