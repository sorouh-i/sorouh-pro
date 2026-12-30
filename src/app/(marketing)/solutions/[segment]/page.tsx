import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Check,
  Building2,
  Users,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { FinalCTA } from "@/components/marketing/FinalCTA";
import { Button } from "@/components/ui/button";

type Segment = {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  icon: LucideIcon;
  investorsRange: string;
  challenges: string[];
  features: string[];
};

const SEGMENTS: Record<string, Segment> = {
  "independent-managers": {
    slug: "independent-managers",
    title: "لمديري الاستثمار المستقلين",
    tagline: "تدير 5–50 مستثمراً عبر Excel وواتساب؟",
    description:
      "نظام واحد يعيد لك ساعاتك، ويحميك قانونياً، ويعطي مستثمريك بوابة احترافية بدلاً من رسائل البريد المتكررة.",
    icon: Users,
    investorsRange: "5 – 50 مستثمراً",
    challenges: [
      "بيانات المستثمرين موزعة بين Excel والبريد وواتساب",
      "طلبات السحب والإيداع تأتي عبر قنوات غير موثقة",
      "مشاركة الأرباح تحتاج رسائل فردية متكررة لكل مستثمر",
      "عند أي نزاع، لا يوجد سجل موثّق يمكن الرجوع إليه",
      "مشاركة الملفات عبر البريد تُنشئ نسخاً متعددة يصعب تتبّعها",
    ],
    features: [
      "لوحة تحكم موحدة لكل المستثمرين في شاشة واحدة",
      "بوابة مستثمر للقراءة فقط ببيانات معزولة لكل حساب",
      "موافقات يدوية على كل طلب سحب أو إيداع",
      "سجل تدقيق دائم (append-only) لكل قرار",
      "تقارير PDF جاهزة لكل مستثمر أو للمحفظة كاملة",
      "مزامنة فورية بين لوحة المدير وبوابة المستثمر",
    ],
  },
  "family-offices": {
    slug: "family-offices",
    title: "لمكاتب العائلات الصغيرة",
    tagline: "تدير 10–80 مستثمراً من العائلة؟",
    description:
      "بوابة احترافية تحفظ الخصوصية، وتُظهر المساءلة، وتحمي العلاقات العائلية من النزاعات المالية غير الموثقة.",
    icon: Building2,
    investorsRange: "10 – 80 مستثمراً",
    challenges: [
      "الخصوصية العائلية تتطلب عزلاً صارماً لبيانات كل فرد",
      "تعدد الأجيال يعني مستويات مختلفة من التوقع التقني",
      "غياب سجل موثّق قد يُحوّل خلافاً مالياً إلى خلاف عائلي",
      "الحاجة لتقارير دورية واضحة لكل فرد بلغة يفهمها",
      "بعض أفراد العائلة لا يستخدمون البريد الإلكتروني بانتظام",
    ],
    features: [
      "عزل بيانات صارم لكل مستثمر (لا يرى أحد بيانات غيره)",
      "واجهة عربية أولاً (RTL) بخط Almarai",
      "توزيعات ربعية مع كشوف PDF قابلة للطباعة",
      "سجل تدقيق يمنع أي تعديل أو حذف بأثر رجعي",
      "دعم فني بشري عبر محادثة داخلية موثقة",
      "إشعارات داخلية بديلة عن البريد الإلكتروني",
    ],
  },
  "emerging-funds": {
    slug: "emerging-funds",
    title: "للصناديق الناشئة",
    tagline: "تدير 20–150 مستثمراً وتحتاج أتمتة؟",
    description:
      "أتمتة التوزيعات، تقليل الأخطاء اليدوية، وسجل تدقيق امتثالي — دون التخلي عن القرار في يدك.",
    icon: TrendingUp,
    investorsRange: "20 – 150 مستثمراً",
    challenges: [
      "التوزيعات الدورية تحتاج دقة عالية وتوثيقاً في كل خطوة",
      "المستثمرون يطلبون شفافية أعلى وتقارير أداء دورية",
      "الأخطاء اليدوية في الحسابات قد تكلف كثيراً من الثقة والمال",
      "الامتثال يتطلب سجلاً لا يمكن التلاعب به أو حذفه",
      "التحقق من الهوية (KYC) يحتاج تدفقاً واضحاً ومعتمداً",
    ],
    features: [
      "إضافة أرباح لكل مستثمر على حدة أو دفعة كاملة",
      "حاسبة عائد متوافقة مع معايير SEC (إفصاحات كاملة)",
      "تقارير أداء على مستوى المستثمر والمحفظة",
      "سجل تدقيق امتثالي (append-only) لكل إجراء",
      "بوابة KYC لرفع الوثائق ومراجعتها من لوحة المدير",
      "جاهزية لواجهات API للمرحلة المتقدمة",
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(SEGMENTS).map((segment) => ({ segment }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ segment: string }>;
}): Promise<Metadata> {
  const { segment } = await params;
  const seg = SEGMENTS[segment];
  if (!seg) {
    return { title: "القسم غير موجود" };
  }
  return {
    title: seg.title,
    description: seg.description,
    alternates: { canonical: `/solutions/${seg.slug}` },
  };
}

export default async function SolutionSegmentPage({
  params,
}: {
  params: Promise<{ segment: string }>;
}) {
  const { segment } = await params;
  const seg = SEGMENTS[segment];
  if (!seg) notFound();

  const Icon = seg.icon;

  return (
    <main>
      {/* رأس الصفحة مع أيقونة القطاع */}
      <section className="bg-gradient-to-b from-slate-50 to-blue-50 px-6 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <Icon className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-extrabold leading-tight text-slate-900 md:text-5xl">
            {seg.title}
          </h1>
          <p className="mt-4 text-lg font-medium text-slate-700">{seg.tagline}</p>
          <p className="mt-3 text-base text-slate-600">{seg.description}</p>
          <p className="mt-4 inline-block rounded-full bg-white px-4 py-1.5 text-sm font-medium text-blue-700 shadow-sm">
            الفئة: {seg.investorsRange}
          </p>
        </div>
      </section>

      {/* التحديات + الميزات */}
      <section className="bg-white px-6 py-16">
        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-bold text-slate-900">
              التحديات التي تحلّها المنصة
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              {seg.challenges.map((challenge) => (
                <li key={challenge} className="flex items-start gap-2">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                  {challenge}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
            <h2 className="text-xl font-bold text-slate-900">ما تحصل عليه</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              {seg.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* CTA */}
        <div className="mx-auto mt-12 max-w-3xl text-center">
          <Link href="/signup">
            <Button size="lg">ابدأ تجربتك المجانية</Button>
          </Link>
          <p className="mt-3 text-sm text-slate-500">
            أو{" "}
            <Link href="/contact" className="text-blue-600 hover:underline">
              تحدث مع فريقنا
            </Link>
          </p>
        </div>
      </section>

      {/* رابط العودة */}
      <div className="bg-slate-50 px-6 py-8">
        <div className="mx-auto max-w-3xl text-center">
          <Link
            href="/solutions"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            <ArrowRight className="h-4 w-4" />
            عرض كل الحلول
          </Link>
        </div>
      </div>

      <FinalCTA />
    </main>
  );
}