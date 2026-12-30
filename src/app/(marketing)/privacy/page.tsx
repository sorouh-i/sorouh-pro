import type { Metadata } from "next";
import { PageHeader } from "@/components/marketing/PageHeader";

export const metadata: Metadata = { title: "سياسة الخصوصية" };

export default function PrivacyPage() {
  return (
    <main>
      <PageHeader title="سياسة الخصوصية" description="آخر تحديث: أكتوبر 2026" />
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-3xl space-y-6 text-sm leading-relaxed text-slate-700">
          <p>هذه صفحة مؤقتة. سيتم استبدالها بسياسة خصوصية كاملة صادرة عن مستشار قانوني قبل الإطلاق العام.</p>
          <p>InvestorDesk هي أداة برمجية لإدارة علاقات المستثمرين. لا نقدم استشارات استثمارية، ولا نتوسط في الأموال، ولا نحتفظ بأموال المستثمرين.</p>
        </div>
      </section>
    </main>
  );
}