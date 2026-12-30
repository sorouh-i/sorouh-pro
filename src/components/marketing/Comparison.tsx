import { Check, X } from "lucide-react";

const rows = [
  "سجل موافقات موثّق",
  "إشعارات فورية",
  "بوابة مستثمر",
  "سجل تدقيق دائم",
  "تقارير PDF",
  "أمان 2FA",
];

export function Comparison() {
  return (
    <section className="bg-slate-50 px-6 py-20">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-center text-3xl font-bold text-slate-900 md:text-4xl">
          لماذا InvestorDesk وليس Excel + واتساب؟
        </h2>
        <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3 text-right font-medium">الميزة</th>
                <th className="px-4 py-3 text-center font-medium">Excel + واتساب</th>
                <th className="px-4 py-3 text-center font-medium text-blue-600">InvestorDesk</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-slate-100">
                  <td className="px-4 py-3 text-slate-700">{r}</td>
                  <td className="px-4 py-3 text-center"><X className="inline h-4 w-4 text-red-400" /></td>
                  <td className="px-4 py-3 text-center"><Check className="inline h-4 w-4 text-emerald-500" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}