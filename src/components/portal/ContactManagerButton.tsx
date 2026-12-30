"use client";
import { useState } from "react";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ContactManagerButton() {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, message }),
    });
    setSending(false);
    if (res.ok) {
      setSuccess(true);
      setMessage("");
      setSubject("");
      setTimeout(() => { setSuccess(false); setOpen(false); }, 2000);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="contact-float rounded-full bg-emerald-600 p-4 text-white shadow-lg transition hover:bg-emerald-700 hover:scale-105"
        aria-label="تواصل مع المدير"
      >
        <MessageCircle className="h-6 w-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">تواصل مع مديرك</h2>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {success ? (
              <div className="mt-6 rounded-lg bg-emerald-50 p-4 text-center text-emerald-800">
                ✓ تم إرسال رسالتك بنجاح. سيتواصل معك المدير قريباً.
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <div>
                  <label className="text-sm font-medium text-slate-700">الموضوع</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="استفسار طلب ..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">الرسالة *</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="اكتب رسالتك هنا..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={sending}>إلغاء</Button>
                  <Button type="submit" disabled={sending || !message.trim()}>
                    {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> جارٍ الإرسال...</> : <><Send className="h-4 w-4" /> إرسال</>}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
