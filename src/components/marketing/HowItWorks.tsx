const steps = [
  { n: "01", title: "أنشئ حسابك", desc: "سجّل كمدير، اختر اسم منصتك، وارفع شعارك. بوابتك جاهزة." },
  { n: "02", title: "أضف مستثمريك", desc: "أدخل بياناتهم يدوياً أو استوردها من ملف. أرسل لهم دعوة للانضمام." },
  { n: "03", title: "سجّل الأرباح", desc: "أضف الأرباح المستحقة لكل مستثمر. تظهر فوراً في بوابته." },
  { n: "04", title: "وافق على الطلبات", desc: "استقبل طلبات السحب والإيداع، واتخذ القرار. كل شيء موثّق." },
];

export function HowItWorks() {
  return (
    <section className="bg-white px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-slate-900 md:text-4xl">
          من التسجيل إلى أول موافقة — في أقل من 10 دقائق
        </h2>
        <div className="mt-12 grid gap-8 md:grid-cols-4">
          {steps.map((s, i) => (
            <div key={i}>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-600">
                {s.n}
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}