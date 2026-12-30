import type { Metadata } from "next";
import { PricingCards } from "@/components/marketing/pricing/PricingCards";
import { ComparisonTable } from "@/components/marketing/pricing/ComparisonTable";
import { FAQ } from "@/components/marketing/pricing/FAQ";
import { FinalCTA } from "@/components/marketing/FinalCTA";

export const metadata: Metadata = {
  title: "الأسعار — ابدأ من 49 دولاراً شهرياً",
  description:
    "أسعار واضحة بلا مفاجآت. ادفع مقابل عدد المستثمرين، لا مقابل ميزات مخفية. كل باقة تشمل الموافقات اليدوية وسجل التدقيق.",
  alternates: { canonical: "/pricing" },
};

const productSchema = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: "InvestorDesk",
  description: "نظام إدارة علاقات المستثمرين للمديرين المستقلين ومكاتب العائلات.",
  offers: [
    { "@type": "Offer", name: "Starter", price: "49", priceCurrency: "USD" },
    { "@type": "Offer", name: "Growth", price: "149", priceCurrency: "USD" },
    { "@type": "Offer", name: "Scale", price: "349", priceCurrency: "USD" },
  ],
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "هل يمكنني تغيير الباقة لاحقاً؟",
      acceptedAnswer: { "@type": "Answer", text: "نعم، يمكنك الترقية أو التخفيض في أي وقت." },
    },
    {
      "@type": "Question",
      name: "هل بياناتي مشفرة؟",
      acceptedAnswer: { "@type": "Answer", text: "نعم، جميع البيانات مشفرة أثناء النقل (TLS) وفي حالة السكون (AES-256)." },
    },
    {
      "@type": "Question",
      name: "هل تقدمون استشارات استثمارية؟",
      acceptedAnswer: { "@type": "Answer", text: "لا، InvestorDesk أداة برمجية لإدارة علاقات المستثمرين فقط." },
    },
  ],
};

export default function PricingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <main>
        <section className="bg-gradient-to-b from-slate-50 to-blue-50 px-6 py-16">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-extrabold text-slate-900 md:text-5xl">
              أسعار واضحة. لا مفاجآت.
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              ادفع مقابل عدد المستثمرين الذين تديرهم، لا مقابل ميزات مخفية. كل باقة تشمل الموافقات اليدوية وسجل التدقيق.
            </p>
          </div>
        </section>
        <PricingCards />
        <ComparisonTable />
        <FAQ />
        <FinalCTA />
      </main>
    </>
  );
}