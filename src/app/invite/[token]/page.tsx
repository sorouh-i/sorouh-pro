"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function InviteAcceptPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  useEffect(() => {
    const token = typeof params.token === "string" ? params.token : "";
    if (token) router.replace(`/signup?token=${encodeURIComponent(token)}`);
    else router.replace("/signup");
  }, [params.token, router]);
  return <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4"><div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 text-center shadow-sm"><div className="mx-auto mb-3 h-9 w-9 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" /><p className="text-sm text-slate-600 dark:text-slate-300">جارٍ تحويلك لإكمال إنشاء الحساب...</p></div></main>;
}
