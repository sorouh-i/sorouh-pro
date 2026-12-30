"use client";
import { X, Clock, Check, CheckCheck } from "lucide-react";

type MsgInfo = {
  text: string;
  timestamp: string;
  readAt?: string;
  deliveredAt?: string;
  readByManager?: boolean;
  readByInvestor?: boolean;
};

export function MessageInfoSheet({ msg, onClose }: { msg: MsgInfo | null; onClose: () => void }) {
  if (!msg) return null;
  const fmt = (iso?: string) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" });
    } catch {
      return iso;
    }
  };
  const isRead = !!(msg.readByManager || msg.readByInvestor);
  const delivered = msg.deliveredAt || msg.timestamp;
  const read = msg.readAt;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-2xl bg-white dark:bg-slate-900 p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">معلومات الرسالة</h3>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
        </div>
        <div className="mb-4 rounded-lg bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-700 dark:text-slate-300 line-clamp-3">{msg.text.slice(0, 200)}</div>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="flex items-center gap-2 text-slate-500"><Clock className="h-4 w-4" /> أُرسلت</span>
            <span className="font-medium text-slate-900 dark:text-white">{fmt(msg.timestamp)}</span>
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="flex items-center gap-2 text-slate-500"><Check className="h-4 w-4" /> وصلت</span>
            <span className="font-medium text-slate-900 dark:text-white">{fmt(delivered)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-500"><CheckCheck className="h-4 w-4 text-emerald-600" /> قرئت</span>
            <span className="font-medium text-slate-900 dark:text-white">{isRead ? (read ? fmt(read) : "قُرئت") : "—"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}