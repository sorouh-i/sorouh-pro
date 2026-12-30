import { Check, X } from "lucide-react";

type Row = {
  name: string;
  starter: boolean;
  growth: boolean;
  scale: boolean;
  enterprise: boolean;
};

const features: Row[] = [
  { name: "بوابة مستثمر", starter: true, growth: true, scale: true, enterprise: true },
  { name: "إضافة أرباح يدوية", starter: true, growth: true, scale: true, enterprise: true },
  { name: "موافقات يدوية", starter: true, growth: true, scale: true, enterprise: true },
  { name: "سجل تدقيق كامل", starter: false, growth: true, scale: true, enterprise: true },
  { name: "تقارير PDF", starter: false, growth: true, scale: true, enterprise: true },
  { name: "علامة تجارية مخصصة", starter: false, growth: true, scale: true, enterprise: true },
  { name: "موافقة مزدوجة", starter: false, growth: true, scale: true, enterprise: true },
  { name: "API + Webhooks", starter: false, growth: false, scale: true, enterprise: true },
  { name: "تكامل CRM", starter: false, growth: false, scale: true, enterprise: true },
  { name: "أدوار متعددة", starter: false, growth: false, scale: true, enterprise: true },
  { name: "White-Label", starter: false, growth: false, scale: false, enterprise: true },
  { name: "SSO", starter: false, growth: false, scale: false, enterprise: true },
  { name: "استضافة مخصصة", starter: false, growth: false, scale: false, enterprise: true },
  { name: "SLA", starter: false, growth: false, scale: false, enterprise: true },
  { name: "مدير حساب مخصص", starter: false, growth: false, scale: false, enterprise: true },
];

function Cell({ value }: { value: boolean }) {
  return value ? (
    <Check className="mx-auto h-4 w-4 text-emerald-500" />
  ) : (
    <X className="mx-auto h-4 w-4 text-slate-300" />
  );
}

export function ComparisonTable() {
  return (
    <section className="bg-slate-50 px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-2xl font-bold text-slate-900 md:text-3xl">
          مقارنة تفصيلية بين الباقات
        </h2>
        <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-right font-medium text-slate-700">
                  الميزة
                </th>
                <th className="px-4 py-3 text-center font-medium text-slate-700">Starter</th>
                <th className="px-4 py-3 text-center font-medium text-blue-600">Growth</th>
                <th className="px-4 py-3 text-center font-medium text-slate-700">Scale</th>
                <th className="px-4 py-3 text-center font-medium text-slate-700">Enterprise</th>
              </tr>
            </thead>
            <tbody>
              {features.map((f, i) => (
                <tr key={f.name} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}>
                  <td className="px-4 py-3 text-slate-700">{f.name}</td>
                  <td className="px-4 py-3"><Cell value={f.starter} /></td>
                  <td className="bg-blue-50/40 px-4 py-3"><Cell value={f.growth} /></td>
                  <td className="px-4 py-3"><Cell value={f.scale} /></td>
                  <td className="px-4 py-3"><Cell value={f.enterprise} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}