"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "هل يمكنني تغيير الباقة لاحقاً؟",
    a: "نعم، يمكنك الترقية أو التخفيض في أي وقت. الفرق يُحتسب تناسبياً على دورتك الحالية دون أي رسوم إضافية.",
  },
  {
    q: "هل هناك رسوم إعداد؟",
    a: "نعم، رسوم إعداد لمرة واحدة تتراوح من 199 إلى 999 دولاراً حسب الباقة، وتغطي onboarding واستيراد البيانات وتخصيص العلامة التجارية.",
  },
  {
    q: "ماذا يحدث إذا تجاوزت عدد المستثمرين؟",
    a: "سنُعلمك مسبقاً عند الاقتراب من الحد. يمكنك الترقية بضغطة زر، ولن نفرض أي رسوم خفية.",
  },
  {
    q: "هل بياناتي مشفرة؟",
    a: "نعم، جميع البيانات مشفرة أثناء النقل (TLS 1.3) وفي حالة السكون (AES-256). عزل بيانات كل مدير يتم عبر Row-Level Security.",
  },
  {
    q: "هل يمكنني إلغاء الاشتراك في أي وقت؟",
    a: "نعم، يمكنك الإلغاء بضغطة زر من صفحة الاشتراك. لن يتم تحصيل أي مبالغ بعد تاريخ الإلغاء، وتبقى بياناتك قابلة للتصدير لمدة 30 يوماً.",
  },
  {
    q: "هل تقدمون استشارات استثمارية؟",
    a: "لا. InvestorDesk أداة برمجية لإدارة علاقات المستثمرين فقط. لا نقدم استشارات استثمارية، ولا نتوسط في الأموال، ولا نحتفظ بها.",
  },
  {
    q: "هل تدعمون الدفع بالعملات الخليجية؟",
    a: "نعم، ندعم Stripe للبطاقات الدولية، وTap/PayTabs للسوق الخليجي (ريال سعودي، درهم إماراتي، دينار كويتي، ريال قطري).",
  },
  {
    q: "ما مدة التجربة المجانية؟",
    a: "14 يوماً كاملة بدون بطاقة ائتمان. يمكنك تجربة جميع ميزات الباقة المختارة، ولا يتم تحصيل أي مبلغ قبل انتهاء التجربة.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="bg-white px-6 py-16">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-center text-2xl font-bold text-slate-900 md:text-3xl">
          الأسئلة الشائعة
        </h2>
        <div className="mt-8 space-y-3">
          {faqs.map((faq, i) => {
            const isOpen = open === i;
            return (
              <div key={i} className="rounded-xl border border-slate-200">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-medium text-slate-900">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}