import Link from "next/link";
import { TrendingUp, CheckCircle, LayoutDashboard, Bell, FileSearch, FileText } from "lucide-react";

const features = [
  { icon: TrendingUp, title: "أضف الأرباح في ثوانٍ", desc: "سجّل ربحاً لمستثمر واحد أو دفعة كاملة. كل قيد يُوثّق بتاريخ وملاحظة، ويظهر فوراً في محفظة المستثمر." },
  { icon: CheckCircle, title: "كل طلب يمرّ بموافقتك", desc: "سحب، إيداع، استفسار، تحديث بيانات — كل طلب يصل إلى صندوق موافقاتك مع إشعار فوري. توافق أو ترفض مع سبب إلزامي." },
  { icon: LayoutDashboard, title: "بوابة يشكرك عليها مستثمروك", desc: "واجهة نظيفة تعرض الرصيد، الأرباح المتراكمة، سجل الطلبات، والمستندات. المستثمر يرى ما يحتاج دون أن يسألك." },
  { icon: Bell, title: "لا مفاجآت. إشعار لكل حركة.", desc: "بريد إلكتروني + إشعار داخل المنصة عند كل ربح يُضاف، كل طلب يُقدّم، وكل قرار يُتخذ." },
  { icon: FileSearch, title: "سجل لا يُمحى. ثقة لا تُشترى.", desc: "من فعل ماذا، متى، ولماذا — كل إجراء مسجّل بشكل دائم. عند أي نزاع، لديك دليل موثّق، لا ذاكرة بشرية." },
  { icon: FileText, title: "تقارير جاهزة في نقرة", desc: "توليد تقرير أداء لكل مستثمر أو لكل المحفظة. PDF بعلامتك التجارية، جاهز للإرسال أو التحميل." },
];

export function Features() {
  return (
    <section className="bg-slate-50 px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-slate-900 md:text-4xl">
          كل ما تحتاجه لإدارة مستثمريك باحترافية
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-sm">
              <f.icon className="h-8 w-8 text-blue-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}