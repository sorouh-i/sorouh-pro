"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function DeviceRebindPage({ params }: { params: Promise<{ token: string }> }) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Resolve the route token client-side without performing any action on GET.
  useEffect(() => { params.then((p) => { setToken(p.token); setReady(true); }); }, [params]);

  async function confirmRebind() {
    if (!token || busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/device-rebind/activate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "تعذر استعادة ربط الهاتف");
      router.replace(result.redirect || "/login");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر استعادة ربط الهاتف");
      setBusy(false);
    }
  }

  return <main dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
    <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 text-xl">↻</div>
      <h1 className="text-xl font-bold text-slate-900">استعادة ربط الهاتف</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">سيتم ربط هذا الجهاز الجديد بحسابك، وإبطال الجلسات على الجهاز السابق. لن تتغير بيانات حسابك أو رصيدك أو أرباحك.</p>
      <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">هذه العملية لا تحدث بمجرد فتح الرابط. اضغط تأكيد الاستعادة عند استخدامك للجهاز الجديد.</div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={!ready || busy} onClick={confirmRebind} className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "جارٍ التنفيذ..." : "تأكيد استعادة ربط الهاتف"}</button>
      <p className="mt-3 text-center text-xs text-slate-500">الرابط مؤقت ولمرة واحدة. بعد التأكيد، سجّل الدخول بكلمة المرور.</p>
    </section>
  </main>;
}
