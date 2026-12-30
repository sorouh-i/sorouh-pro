"use client";
import Link from "next/link";
import { Clock } from "lucide-react";
import { usePreferences } from "@/lib/preferences-context";

export default function PendingPage() {
  const { language } = usePreferences();
  const isAr = language === "ar";

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="flex min-h-[70vh] items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warning/15 text-warning">
          <Clock className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-ink">
          {isAr ? "حسابك قيد المراجعة" : "Your account is under review"}
        </h1>
        <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
          {isAr
            ? "تم إنشاء حسابك بنجاح. يرجى الانتظار حتى يقوم المدير بمراجعة طلب انضمامك والموافقة عليه. ستتلقى إشعاراً بمجرد التفعيل."
            : "Your account has been created successfully. Please wait while the manager reviews and approves your join request. You will be notified once it is activated."}
        </p>
        <div className="mt-6">
          <Link
            href="/login"
            className="text-sm font-medium text-brand-600 hover:underline"
          >
            {isAr ? "العودة لتسجيل الدخول" : "Back to sign in"}
          </Link>
        </div>
      </div>
    </div>
  );
}
