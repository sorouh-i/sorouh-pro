import type { Metadata } from "next";
import { PageHeader } from "@/components/marketing/PageHeader";
import { FinalCTA } from "@/components/marketing/FinalCTA";

export const metadata: Metadata = {
  title: "عن InvestorDesk",
  description: "أداة إدارة علاقات مستثمرين صُممت للمدير أولاً. لا وسيطاً، لا استشارات، فقط نظام يضع القرار في يدك.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main>
      <PageHeader
        title="نؤمن أن القرار المالي يبقى في يد المدير"
        description="InvestorDesk ليست منصة استثمار. إنها أداة إدارة علاقات مستثمرين — صُممت للمدير المستقل ومكتب العائلة الصغير أولاً."
      />
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-3xl space-y-6 text-slate-700 leading-relaxed">
          <p>
            نشأ InvestorDesk من ملاحظة بسيطة: أدوات إدارة المستثمرين الموجودة عالمياً تُصمّم للصناديق الكبيرة، وتفترض أن الأتمتة الكاملة هي القيمة. لكن المدير المستقل لا يريد أتمتة القرار المالي — يريد الاحتفاظ به، مع توثيق.
          </p>
          <p>
            لذلك، لا يوجد "موافقة تلقائية" في أي باقة. حتى في Enterprise، الأتمتة تقتصر على التذكيرات والتصنيف، وليس على تنفيذ الحركات المالية. هذا يبني الثقة ويحمي المدير.
          </p>
          <p>
            نبني بالعربية أولاً، لأن السوق الخليجي والعربي يحتاج حلولاً تحترم متطلبات الشفافية والمساءلة، دون الاعتماد على أدوات مصممة لثقافة مختلفة.
          </p>
        </div>
      </section>
      <FinalCTA />
    </main>
  );
}