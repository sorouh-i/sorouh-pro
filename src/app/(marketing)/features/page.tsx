import type { Metadata } from "next";
import { PageHeader } from "@/components/marketing/PageHeader";
import { Features } from "@/components/marketing/Features";
import { FinalCTA } from "@/components/marketing/FinalCTA";

export const metadata: Metadata = {
  title: "الميزات — كل ما تحتاجه لإدارة المستثمرين",
  description: "موافقات يدوية، بوابة مستثمر، سجل تدقيق، تقارير PDF، وإشعارات فورية. كل شيء في منصة واحدة.",
  alternates: { canonical: "/features" },
};

export default function FeaturesPage() {
  return (
    <main>
      <PageHeader
        title="ميزات تضع القرار في يدك، والشفافية في يدهم"
        description="ستة أنظمة متكاملة تعمل معاً: أرباح، موافقات، بوابة، إشعارات، سجل تدقيق، وتقارير. كل ميزة مصممة لتخدم المدير أولاً."
      />
      <Features />
      <FinalCTA />
    </main>
  );
}