import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Calendar, Clock, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/marketing/PageHeader";
import { FinalCTA } from "@/components/marketing/FinalCTA";

type Post = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  author: string;
  body: string[];
};

const POSTS: Record<string, Post> = {
  "investor-relations-crm-guide": {
    slug: "investor-relations-crm-guide",
    title: "دليل إدارة علاقات المستثمرين للمدير المستقل",
    excerpt:
      "كيف تنظم علاقاتك مع مستثمريك دون أن تفقد السيطرة على القرار المالي.",
    date: "2026-10-01",
    readTime: "7 دقائق قراءة",
    author: "فريق InvestorDesk",
    body: [
      "إدارة علاقات المستثمرين ليست Excel. إنها عملية موثقة تبدأ من أول اجتماع، وتنتهي عند أي نزاع مستقبلي — لأن ما لا يُوثَّق لا يُحمى. المدير المستقل الذي يدير 5–50 مستثمراً يعرف هذا جيداً: كل رقم في واتساب، كل موافقة شفهية، كل ربح في بريد — كلها نقاط ضعف محتملة عند أول تساؤل.",
      "المشكلة الحقيقية ليست في الأرقام، بل في العشوائية. عندما يسألك مستثمر: «أين أرباحي؟»، تحتاج إلى دقيقة واحدة للوصول إلى إجابة موثقة، لا إلى ساعة من البحث بين ملفات ومحادثات متفرقة. وعندما تُقدّم قرار رفض، تحتاج إلى سبب مكتوب يراه المستثمر في بوابته — لا إلى رسالة صوتية قد تُنسى.",
      "الحل ليس أداة إضافية تُضاف إلى أدواتك الحالية، بل نظام واحد يجمع: بيانات المستثمر، طلباته، أرباحه، وقراراتك. هذا ما يفعله InvestorDesk: كل مستثمريك في لوحة واحدة، وكل قرار يمرّ بموافقتك اليدوية، وكل حركة موثقة في سجل تدقيق append-only لا يمكن تعديله أو حذفه.",
      "ثلاث قواعد ذهبية يمكنك تطبيقها هذا الشهر، قبل أن تشتري أي نظام: (1) لا حركة مالية دون موافقة موثقة، (2) كل ربح يُسجَّل بتاريخ وملاحظة واضحة، (3) كل رفض يحمل سبباً يراه المستثمر في بوابته. هذه القواعد الثلاث تحميك قانونياً وتُظهر احترافيتك، حتى لو بقيت تعمل على Excel مؤقتاً.",
      "لا تنتظر أن يصبح لديك 50 مستثمراً لتبدأ التنظيم. الفوضى تتراكم أسرع مما تظن، وتكلفة الترتيب بعد النزاع أكبر بكثير من تكلفة الترتيب من البداية. ابدأ اليوم بنظام واحد، وستشكر نفسك بعد سنة.",
    ],
  },
  "how-to-manage-investors-without-excel": {
    slug: "how-to-manage-investors-without-excel",
    title: "كيف تدير مستثمرين بدون Excel",
    excerpt:
      "ثلاثة أنظمة يجب أن تحل محل جداول البيانات، ولماذا Excel يفشل بعد 20 مستثمراً.",
    date: "2026-10-08",
    readTime: "6 دقائق قراءة",
    author: "فريق InvestorDesk",
    body: [
      "Excel رائع للحسابات، لكنه كارثي كأداة علاقات مستثمرين. لماذا؟ لأنه لا يوثّق من فعل ماذا ومتى، ولا يمنع التعديل بعد الحفظ، ولا يعطي المستثمر وصولاً آمناً لبياناته. باختصار: Excel مصمّم لشخص واحد، لكن علاقات المستثمرين مصمّمة لمجموعة من الأشخاص — كلٌّ له حقه في رؤية بياناته هو فقط.",
      "بعد 20 مستثمراً، تبدأ المشاكل الحقيقية: صيغ Excel تتعقّد وتصبح عرضة للكسر عند أي تعديل. مشاركة الملف عبر البريد تُنشئ نسخاً متعددة يصعب تتبّعها. تحديث ربح لأحد المستثمرين لا يصل إلى جميع النسخ في الوقت المناسب. وعند أول مراجعة أو نزاع، تكتشف أنك لا تملك سجلاً واحداً موثوقاً.",
      "البدائل الثلاثة التي يجب أن تتبناها: (1) سجل علاقات موحد لكل المستثمرين، (2) بوابة مستثمر للقراءة فقط تُري كل مستثمر بياناته دون أن تُري غيره، (3) سجل تدقيق دائم لكل قرار يُتخذ. بدون واحد من هذه الثلاثة على الأقل، تبقى تعتمد على الذاكرة البشرية — وهذا خطر لا يمكن تحمّله في إدارة أموال الآخرين.",
      "InvestorDesk يقدّم الثلاثة معاً كمنتج واحد، فلا تحتاج لدمج أدوات متفرقة: بيانات المستثمرين، الأرباح، الطلبات، الموافقات، المستندات — كل شيء في مكان واحد، مع سجل تدقيق يوثّق كل خطوة. هذا يعني أنك تستعيد ساعاتك الشهرية، وتحصل على راحة بال لا تُقدّر بثمن عند أول نزاع.",
    ],
  },
  "audit-trail-importance-finance": {
    slug: "audit-trail-importance-finance",
    title: "لماذا سجل التدقيق هو منتجك الحقيقي",
    excerpt: "المدير لا يشتري واجهة. يشتري الدليل الذي يحميه عند النزاع.",
    date: "2026-10-15",
    readTime: "5 دقائق قراءة",
    author: "فريق InvestorDesk",
    body: [
      "الواجهات الجميلة تُباع مرة واحدة. سجل التدقيق يحمي المدير لسنوات. لذلك، في InvestorDesk، سجل التدقيق هو append-only من اليوم الأول: لا يمكن تعديله، ولا حذفه، ولا تجاوزه. كل إجراء يُضاف كسطر جديد، ولا يوجد زر لحذف السطر السابق.",
      "لماذا يهم هذا؟ لأن أي نزاع مالي يعود في جوهره إلى سؤال واحد: «من قال ماذا، ومتى؟». بدون سجل موثّق، تصبح الكلمة ضد الكلمة، وتضيع الحقيقة وسط الذكريات المتباينة. مع السجل، تصبح الحقيقة واضحة ومستقلة عن أي طرف.",
      "سجل التدقيق ليس ميزة رفاهية تُضاف في الباقة المتقدمة. هو أساس الثقة التي تجعل المستثمر يعود إليك بالاستثمار التالي، ويوصي بك لغيره. عندما يعرف المستثمر أن كل قرار موثق، يثق أنك تحترم أمواله كما تحترم سمعتك.",
      "في كل قرار تُصدره — موافقة، رفض، تنفيذ، إضافة ربح، تعليق حساب — InvestorDesk يوثّق تلقائياً: المنفّذ، الوقت، الإجراء، الكيان، والتفاصيل. هذا هو منتجك الحقيقي: الثقة الموثّقة التي تحميك من أي طعن مستقبلي، وتفتح لك أبواب مستثمرين جدد يبحثون عن مدير يوثّق.",
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(POSTS).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = POSTS[slug];
  if (!post) {
    return { title: "المقال غير موجود" };
  }
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = POSTS[slug];
  if (!post) notFound();

  const formattedDate = new Date(post.date).toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main>
      <PageHeader title={post.title} description={post.excerpt} />

      <section className="bg-white px-6 py-16">
        <article className="mx-auto max-w-3xl">
          {/* شريط المعلومات */}
          <div className="mb-8 flex flex-wrap items-center gap-4 border-b border-slate-200 pb-6 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {formattedDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {post.readTime}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" />
              {post.author}
            </span>
          </div>

          {/* محتوى المقال */}
          <div className="space-y-5 text-base leading-relaxed text-slate-700">
            {post.body.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {/* شريط التنقل السفلي */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
            >
              <ArrowRight className="h-4 w-4" />
              العودة إلى المدونة
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              ابدأ تجربتك المجانية
              <ArrowRight className="h-4 w-4 rotate-180" />
            </Link>
          </div>
        </article>
      </section>

      <FinalCTA />
    </main>
  );
}