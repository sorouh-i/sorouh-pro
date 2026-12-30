import { FileSpreadsheet, Clock, AlertTriangle } from "lucide-react";

const problems = [
  { icon: FileSpreadsheet, title: "سجلات مبعثرة", text: "رقم السحب في واتساب، الرصيد في Excel، والموافقة في بريدك. عندما يسأل المستثمر 'أين أرباحي؟'، تبدأ البحث." },
  { icon: Clock, title: "ساعات تضيع شهرياً", text: "إضافة الأرباح يدوياً، إرسال التقارير، والرد على كل استفسار. وقتك يذهب إلى الإدارة، لا إلى الاستثمار." },
  { icon: AlertTriangle, title: "مخاطر بلا سجل", text: "بدون سجل موافقات موثّق، أي نزاع يصبح كلمة ضد كلمة. أنت تحتاج إلى دليل، لا إلى ذاكرة." },
];

export function Problem() {
  return (
    <section className="bg-slate-50 px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="mx-auto max-w-3xl text-center text-3xl font-bold text-slate-900 md:text-4xl">
          إدارة المستثمرين عبر Excel وواتساب؟ أنت تخسر أكثر مما تظن.
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {problems.map((p, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6">
              <p.icon className="h-8 w-8 text-blue-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{p.text}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-12 max-w-2xl text-center text-xl font-medium text-slate-700">
          الحل ليس مزيداً من الأدوات المبعثرة. الحل هو نظام واحد يعرف كل شيء.
        </p>
      </div>
    </section>
  );
}