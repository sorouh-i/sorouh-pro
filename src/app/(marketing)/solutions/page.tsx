import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Users, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/marketing/PageHeader";
import { FinalCTA } from "@/components/marketing/FinalCTA";

export const metadata: Metadata = {
  title: "الحلول — حسب حجم عملك",
  description: "حلول مخصصة لمديري الاستثمار المستقلين، مكاتب العائلات، والصناديق الناشئة.",
  alternates: { canonical: "/solutions" },
};

const segments = [
  {
    href: "/solutions/independent-managers",
    icon: Users,
    title: "لمديري الاستثمار المستقلين",
    desc: "تدير 5–50 مستثمراً عبر Excel وواتساب؟ نظام واحد يعيد لك ساعاتك ويحميك قانونياً.",
  },
  {
    href: "/solutions/family-offices",
    icon: Building2,
    title: "لمكاتب العائلات الصغيرة",
    desc: "10–80 مستثمراً من العائلة؟ بوابة احترافية تحفظ الخصوصية وتُظهر المساءلة.",
  },
  {
    href: "/solutions/emerging-funds",
    icon: TrendingUp,
    title: "للصناديق الناشئة",
    desc: "20–150 مستثمراً؟ أتمتة التوزيعات الربعية وتقليل الأخطاء اليدوية.",
  },
];

export default function SolutionsPage() {
  return (
    <main>
      <PageHeader
        title="حل لكل حجم من أعمالك"
        description="سواء كنت تدير 5 مستثمرين أو 150، لدينا الإعداد المناسب لك."
      />
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-5xl grid gap-6 md:grid-cols-3">
          {segments.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="group rounded-2xl border border-slate-200 p-6 transition hover:border-blue-400 hover:shadow-md"
            >
              <s.icon className="h-10 w-10 text-blue-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-blue-600">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
              <span className="mt-4 inline-block text-sm font-medium text-blue-600">
                اقرأ المزيد ←
              </span>
            </Link>
          ))}
        </div>
      </section>
      <FinalCTA />
    </main>
  );
}