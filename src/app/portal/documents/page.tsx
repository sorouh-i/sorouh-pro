"use client";
import { FileText, Download, Loader2 } from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { usePreferences } from "@/lib/preferences-context";

export default function PortalDocumentsPage() {
  const { data, loading, lastSync } = useLiveData<any>("/api/documents", 60000);
  const { language } = usePreferences();
  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-ink-muted" />
      </div>
    );
  }

  const documents = data?.documents || [];

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">
            {isAr ? "المستندات" : "Documents"}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {isAr
              ? "كشوفات اتفاقيات وتقارير."
              : "Statements, agreements, and reports."}
          </p>
        </div>
        <LiveSyncIndicator lastSync={lastSync} />
      </div>

      {documents.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center">
          <p className="text-sm text-ink-tertiary">
            {isAr
              ? "لا توجد مستندات متاحة حالياً."
              : "No documents available at the moment."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((d: any) => (
            <div
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-brand-500/10 p-2 text-brand-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-ink">{d.title}</p>
                  <p className="text-xs text-ink-tertiary">
                    {d.fileName} ·{" "}
                    {new Date(d.uploadedAt).toLocaleDateString(locale)}
                  </p>
                </div>
              </div>
              <a
                href={d.fileUrl}
                download
                className="flex items-center gap-1 rounded-lg bg-brand-500/10 px-3 py-1.5 text-xs font-medium text-brand-600 transition hover:bg-brand-500/20"
              >
                <Download className="h-3 w-3" />{" "}
                {isAr ? "تحميل" : "Download"}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
