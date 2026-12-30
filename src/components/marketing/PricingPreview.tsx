import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const plans = [
  { name: "Starter", price: 49, investors: "حتى 10 مستثمرين", features: ["بوابة مستثمر", "إضافة أرباح يدوية", "طلبات سحب/إيداع"] },
  { name: "Growth", price: 149, investors: "حتى 50 مستثمراً", features: ["كل ميزات Starter", "سجل تدقيق كامل", "علامة تجارية مخصصة"], featured: true },
  { name: "Scale", price: 349, investors: "حتى 200 مستثمر", features: ["كل ميزات Growth", "API + Webhooks", "أدوار متعددة"] },
];

export function PricingPreview() {
  return (
    <section className="bg-white px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-slate-900 md:text-4xl">
          ابدأ صغيراً. كبّر عندما تحتاج.
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {plans.map((p, i) => (
            <div key={i} className={`relative rounded-2xl border p-6 ${p.featured ? "border-blue-500 shadow-lg" : "border-slate-200"}`}>
              {p.featured && (
                <span className="absolute -top-3 right-6 rounded-full bg-blue-600 px-3 py-1 text-xs font-medium text-white">
                  الأكثر شعبية
                </span>
              )}
              <h3 className="text-lg font-bold text-slate-900">{p.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{p.investors}</p>
              <p className="mt-4 text-3xl font-extrabold text-slate-900">
                ${p.price}
                <span className="text-sm font-normal text-slate-500">/شهر</span>
              </p>
              <ul className="mt-6 space-y-2 text-sm text-slate-600">
                {p.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="mt-6 block">
              <Button className="w-full" variant={p.featured ? "primary" : "outline"}>
                ابدأ الآن
              </Button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}