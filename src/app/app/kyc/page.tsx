"use client";

import "@/lib/sync-bus";
import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, FileText, Loader2, Check, X, Eye, Clock, AlertCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveData } from "@/lib/use-live-data";
import { LiveSyncIndicator } from "@/components/ui/LiveSyncIndicator";
import { cn } from "@/lib/utils";

const tabs = [
  { key: "pending", label: "������� ��������" },
  { key: "verified", label: "������" },
  { key: "rejected", label: "������" },
];

export default function KycReviewPage() {
  const { data, loading, lastSync, reload } = useLiveData<{ kycDocuments: any[] }>("/api/kyc", 30000);
  const [tab, setTab] = useState<"pending" | "verified" | "rejected">("pending");
  const [reviewing, setReviewing] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kycDocs = data?.kycDocuments || [];
  const filtered = kycDocs.filter((k) => k.status === tab);
  const counts = {
    pending: kycDocs.filter((k) => k.status === "pending").length,
    verified: kycDocs.filter((k) => k.status === "verified").length,
    rejected: kycDocs.filter((k) => k.status === "rejected").length,
  };

  async function submitReview(id: string, status: "verified" | "rejected") {
    if (status === "rejected" && !rejectReason.trim()) {
      return setError("��� ����� �����");
    }
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/kyc/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, reason: rejectReason }),
    });
    setSubmitting(false);
    if (res.ok) {
      setReviewing(null);
      setRejectReason("");
      setAction(null);
      reload();
    } else {
      const err = await res.json().catch(() => ({}));
      setError(err.error || "��� �����");
    }
  }

  function openReview(doc: any) {
    setReviewing(doc);
    setAction(null);
    setRejectReason("");
    setError(null);
  }

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">������ �� ������ (KYC)</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">���� ����� ���������� �������� �� ������.</p>
        </div>
        <LiveSyncIndicator lastSync={lastSync} />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition",
              tab === t.key
                ? "border-b-2 border-emerald-600 text-emerald-600 dark:text-emerald-400"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            {t.label}
            {counts[t.key as keyof typeof counts] > 0 && (
              <span className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                t.key === "pending" ? "bg-red-500 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              )}>
                {counts[t.key as keyof typeof counts]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-12 text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">�� ���� ����� �� ��� �������.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((doc) => (
            <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg",
                  doc.status === "pending" ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600" :
                  doc.status === "verified" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600" :
                  "bg-red-100 dark:bg-red-900/30 text-red-600"
                )}>
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">{doc.investorName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {doc.fileName} � {new Date(doc.uploadedAt).toLocaleDateString("ar-SA")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-slate-100 dark:bg-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                  title="��� �������"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                {doc.status === "pending" && (
                  <Button size="sm" onClick={() => openReview(doc)}>
                    <Eye className="h-4 w-4" /> ������
                  </Button>
                )}
                {doc.status !== "pending" && (
                  <span className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium",
                    doc.status === "verified" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                    "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                  )}>
                    {doc.status === "verified" ? "������" : "������"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-800 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 p-4">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">������ ����� KYC</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{reviewing.investorName} � {reviewing.investorEmail}</p>
              </div>
              <button onClick={() => setReviewing(null)} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            {/* Preview */}
            <div className="bg-slate-50 dark:bg-slate-900 p-4 max-h-[60vh] overflow-y-auto">
              <div className="rounded-xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {reviewing.fileName.toLowerCase().match(/\.(jpg|jpeg|png|webp)$/) ? (
                  <img src={reviewing.fileUrl} alt="KYC Document" className="w-full h-auto" />
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-center">
                    <FileText className="h-16 w-16 text-slate-400" />
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">������ PDF ��� ����� ������</p>
                    <a
                      href={reviewing.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700"
                    >
                      <ExternalLink className="h-4 w-4" /> ��� ����� �� ����� ����
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700">
              {action === "reject" ? (
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
                    <AlertCircle className="h-4 w-4 text-red-500" /> ��� ����� (�����)
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={3}
                    placeholder="����: ������ ��� ����ɡ �� ������� ������ ��������..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm dark:text-white focus:border-red-500 focus:outline-none"
                    autoFocus
                  />
                  {error && <p className="text-xs text-red-600">{error}</p>}
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => { setAction(null); setError(null); }} disabled={submitting}>�����</Button>
                    <Button
                      onClick={() => submitReview(reviewing.id, "rejected")}
                      disabled={submitting || !rejectReason.trim()}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> ����...</> : <><X className="h-4 w-4" /> ����� �����</>}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row justify-end gap-2">
                  <Button variant="outline" onClick={() => setReviewing(null)} disabled={submitting}>�����</Button>
                  <Button
                    variant="danger"
                    onClick={() => setAction("reject")}
                    disabled={submitting}
                  >
                    <X className="h-4 w-4" /> ���
                  </Button>
                  <Button
                    onClick={() => submitReview(reviewing.id, "verified")}
                    disabled={submitting}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> ����...</> : <><Check className="h-4 w-4" /> ���� �������</>}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
