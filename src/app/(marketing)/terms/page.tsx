import type { Metadata } from "next";
import { PageHeader } from "@/components/marketing/PageHeader";

export const metadata: Metadata = { title: "شروط الاستخدام" };

export default function TermsPage() {
  return (
    <main>
      <PageHeader title="شروط الاستخدام" description="آخر تحديث: أكتوبر 2026" />
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-3xl space-y-6 text-sm leading-relaxed text-slate-700">
          <p>هذه صفحة مؤقتة. سيتم استبدالها بشروط استخدام كاملة صادرة عن مستشار قانوني قبل الإطلاق العام.</p>
          <p>كل مدير مسؤول عن الالتزام بالتراخيص المطلوبة في ولايته القضائية. InvestorDesk ليست بديلاً عن الترخيص التنظيمي.</p>
        </div>
      </section>
    </main>
  );
}