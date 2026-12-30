"use client";
import { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";

function InviteRedirect() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  useEffect(() => {
    if (token) router.replace(`/signup?token=${encodeURIComponent(token)}`);
  }, [token, router]);
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 text-center shadow-sm">
        {token ? (
          <>
            <div className="mx-auto mb-4 h-10 w-10 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
            <h1 className="font-bold text-slate-900 dark:text-white">جارٍ تحويلك لإكمال إنشاء الحساب</h1>
            <p className="mt-2 text-sm text-slate-500">أدخل بريد الدعوة وكلمة المرور التي تريد استخدامها. لن يتم تفعيل الرابط قبل إكمال التسجيل.</p>
          </>
        ) : (
          <>
            <h1 className="font-bold text-slate-900 dark:text-white">رابط الدعوة غير مكتمل</h1>
            <p className="mt-2 text-sm text-slate-500">الرابط لا يحتوي على رمز الدعوة. اطلب رابطاً جديداً من الإدارة.</p>
            <a className="mt-4 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm text-white" href="/login">العودة لتسجيل الدخول</a>
          </>
        )}
      </section>
    </main>
  );
}

export default function AcceptInvitePage() {
  return <Suspense fallback={<main className="min-h-screen flex items-center justify-center">جارٍ التحميل...</main>}><InviteRedirect /></Suspense>;
}
