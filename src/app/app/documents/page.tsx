"use client";

import "@/lib/sync-bus";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Upload, FileText, Trash2, Loader2, Download, Archive, RotateCcw, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { useLiveData } from "@/lib/use-live-data";

const dict = {
  ar: {
    title: "المستندات",
    subtitle: "رفع ومشاركة المستندات مع المستثمرين.",
    viewActive: "عرض النشطة",
    archiveCount: "الأرشيف ({n})",
    uploadNew: "رفع مستند جديد",
    docTitle: "عنوان المستند *",
    docTitlePlaceholder: "كشف حساب Q3 2026",
    audience: "الجمهور",
    allInvestors: "جميع المستثمرين",
    specificInvestors: "مستثمرون محددون",
    file: "الملف *",
    fileHint: "PDF أو صورة أو Office أو TXT، حتى 15MB",
    pickInvestors: "اختر المستثمرين",
    uploading: "جارٍ الرفع...",
    uploadBtn: "رفع المستند",
    uploadSuccess: "تم رفع المستند بنجاح ✓",
    uploadFail: "فشل الرفع",
    archiveConfirm: "أرشفة هذا المستند؟ سيبقى الملف محفوظاً ولن يظهر للمستثمرين.",
    archiveFail: "تعذرت أرشفة المستند",
    archiveSuccess: "تمت أرشفة المستند مع الاحتفاظ بسجله",
    restoreFail: "تعذرت استعادة المستند",
    restoreSuccess: "تمت استعادة المستند",
    archivedDocs: "المستندات المؤرشفة",
    activeDocs: "المستندات النشطة",
    empty: "لا توجد مستندات بعد.",
    everyone: "الجميع",
    investorCount: "{n} مستثمر",
    download: "تحميل",
    restore: "استعادة",
    archive: "أرشفة",
  },
  en: {
    title: "Documents",
    subtitle: "Upload and share documents with investors.",
    viewActive: "View active",
    archiveCount: "Archive ({n})",
    uploadNew: "Upload new document",
    docTitle: "Document title *",
    docTitlePlaceholder: "Q3 2026 statement",
    audience: "Audience",
    allInvestors: "All investors",
    specificInvestors: "Specific investors",
    file: "File *",
    fileHint: "PDF, image, Office, or TXT, up to 15MB",
    pickInvestors: "Pick investors",
    uploading: "Uploading...",
    uploadBtn: "Upload document",
    uploadSuccess: "Document uploaded successfully ✓",
    uploadFail: "Upload failed",
    archiveConfirm: "Archive this document? The file is kept but hidden from investors.",
    archiveFail: "Could not archive document",
    archiveSuccess: "Document archived with its record kept",
    restoreFail: "Could not restore document",
    restoreSuccess: "Document restored",
    archivedDocs: "Archived documents",
    activeDocs: "Active documents",
    empty: "No documents yet.",
    everyone: "Everyone",
    investorCount: "{n} investor(s)",
    download: "Download",
    restore: "Restore",
    archive: "Archive",
  },
} as const;

function useLocaleInfo() {
  const pathname = usePathname();
  const seg = pathname?.split("/")[1];
  const locale: "ar" | "en" = seg === "en" ? "en" : "ar";
  const isRTL = locale === "ar";
  useEffect(() => {
    const prevLang = document.documentElement.lang;
    const prevDir = document.documentElement.dir;
    document.documentElement.lang = locale;
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    return () => {
      document.documentElement.lang = prevLang;
      document.documentElement.dir = prevDir;
    };
  }, [locale, isRTL]);
  return { locale, isRTL, t: dict[locale] };
}

export default function DocumentsPage() {
  const { locale, isRTL, t } = useLocaleInfo();
  const { data: docsData, loading, lastSync, reload } = useLiveData<any>("/api/documents", 60000);
  const { data: invData } = useLiveData<any>("/api/investors", 30000);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState<"all" | "specific">("all");
  const [selectedInvestors, setSelectedInvestors] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const documents = showArchived ? (docsData?.archivedDocuments || []) : (docsData?.documents || []);
  const investors = invData?.investors || [];

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title.trim()) return;
    setUploading(true);
    setMessage(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("audience", audience);
    if (audience === "specific") formData.append("investorIds", JSON.stringify(selectedInvestors));

    const res = await fetch("/api/documents", { method: "POST", body: formData });
    setUploading(false);

    if (res.ok) {
      setTitle("");
      setFile(null);
      setSelectedInvestors([]);
      setMessage({ text: t.uploadSuccess, ok: true });
      reload();
    } else {
      setMessage({ text: t.uploadFail, ok: false });
    }
  }

  async function deleteDoc(id: string) {
    if (!confirm(t.archiveConfirm)) return;
    const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { setMessage({ text: data.error || t.archiveFail, ok: false }); return; }
    setMessage({ text: t.archiveSuccess, ok: true });
    reload();
  }

  async function restoreDoc(id: string) {
    const response = await fetch(`/api/documents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: false }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setMessage({ text: result.error || t.restoreFail, ok: false });
    else { setMessage({ text: t.restoreSuccess, ok: true }); reload(); }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  const dateLocale = locale === "en" ? "en-US" : "ar-SA";

  return (
    <div className="min-w-0 space-y-6" dir={isRTL ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{t.title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setShowArchived((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            <Archive className="h-3.5 w-3.5" />
            {showArchived ? t.viewActive : t.archiveCount.replace("{n}", String(docsData?.archivedDocuments?.length || 0))}
          </button>
          <LiveSyncIndicator lastSync={lastSync} />
        </div>
      </div>

      {/* Upload form */}
      <form onSubmit={handleUpload} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Upload className="h-4 w-4" />
          </span>
          <h2 className="text-base font-semibold text-slate-900">{t.uploadNew}</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-slate-700">{t.docTitle}</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              placeholder={t.docTitlePlaceholder}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">{t.audience}</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as "all" | "specific")}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">{t.allInvestors}</option>
              <option value="specific">{t.specificInvestors}</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">
              {t.file} <span className="text-xs font-normal text-slate-500">{t.fileHint}</span>
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.pptx,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs"
            />
          </div>
          {audience === "specific" && (
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-slate-700">{t.pickInvestors}</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {investors.map((inv: any) => (
                  <button
                    type="button"
                    key={inv.id}
                    onClick={() => {
                      if (selectedInvestors.includes(inv.id)) setSelectedInvestors(selectedInvestors.filter((x) => x !== inv.id));
                      else setSelectedInvestors([...selectedInvestors, inv.id]);
                    }}
                    className={`rounded-full border px-3 py-1 text-xs transition ${
                      selectedInvestors.includes(inv.id)
                        ? "border-blue-400 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {inv.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {message && (
          <p className={`text-sm ${message.ok ? "text-emerald-600" : "text-red-600"}`}>{message.text}</p>
        )}

        <Button type="submit" disabled={uploading || !file || !title.trim()}>
          {uploading ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> {t.uploading}</>
          ) : (
            <><Upload className="h-4 w-4" /> {t.uploadBtn}</>
          )}
        </Button>
      </form>

      {/* Documents list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <FolderOpen className="h-4 w-4 text-slate-400" />
          <h2 className="font-semibold text-slate-900">
            {showArchived ? t.archivedDocs : t.activeDocs} ({documents.length})
          </h2>
        </div>

        {documents.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">{t.empty}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {documents.map((d: any) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="shrink-0 rounded-lg bg-blue-50 p-2 text-blue-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{d.title}</p>
                    <p className="truncate text-xs text-slate-500">
                      {d.fileName} · {new Date(d.uploadedAt).toLocaleDateString(dateLocale)} ·{" "}
                      {d.audience === "all" ? t.everyone : t.investorCount.replace("{n}", String(d.investorIds?.length || 0))}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <a
                    href={d.fileUrl}
                    download
                    className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                    title={t.download}
                  >
                    <Download className="h-4 w-4" />
                  </a>
                  {showArchived ? (
                    <button
                      onClick={() => restoreDoc(d.id)}
                      className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
                      title={t.restore}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t.restore}
                    </button>
                  ) : (
                    <button
                      onClick={() => deleteDoc(d.id)}
                      className="rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                      title={t.archive}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
