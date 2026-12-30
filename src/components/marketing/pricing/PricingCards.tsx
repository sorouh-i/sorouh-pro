"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

type Billing = "monthly" | "yearly";

const plans = [
  {
    name: "Starter",
    monthly: 49,
    yearly: 39,
    investors: "حتى 10 مستثمرين",
    description: "للمدير المستقل",
    features: [
      "بوابة مستثمر كاملة",
      "إضافة أرباح يدوية",
      "طلبات سحب/إيداع",
      "إشعارات بريد إلكتروني",
    ],
    cta: "ابدأ الآن",
    variant: "outline" as const,
  },
  {
    name: "Growth",
    monthly: 149,
    yearly: 119,
    investors: "حتى 50 مستثمراً",
    description: "لمكاتب العائلات الصغيرة",
    features: [
      "كل ميزات Starter",
      "سجل تدقيق كامل",
      "تقارير PDF",
      "علامة تجارية مخصصة",
      "موافقة مزدوجة",
    ],
    cta: "ابدأ الآن",
    featured: true,
    variant: "primary" as const,
  },
  {
    name: "Scale",
    monthly: 349,
    yearly: 279,
    investors: "حتى 200 مستثمر",
    description: "للصناديق الناشئة",
    features: [
      "كل ميزات Growth",
      "API + Webhooks",
      "تكامل مع CRM",
      "أدوار متعددة",
      "تقارير متقدمة",
    ],
    cta: "ابدأ الآن",
    variant: "outline" as const,
  },
  {
    name: "Enterprise",
    monthly: null,
    yearly: null,
    investors: "غير محدود",
    description: "للمؤسسات",
    features: [
      "كل ميزات Scale",
      "White-Label كامل",
      "SSO + استضافة مخصصة",
      "SLA + مدير حساب",
    ],
    cta: "تواصل معنا",
    variant: "secondary" as const,
  },
];

export function PricingCards() {
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <section className="bg-white px-6 py-16">
      <div className="mx-auto max-w-7xl">
        <div className="flex justify-center">
          <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1">
            <button
              onClick={() => setBilling("monthly")}
              className={`rounded-full px-5 py-2 text-sm font-medium transition ${
                billing === "monthly"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              شهري
            </button>
            <button
              onClick={() => setBilling("yearly")}
              className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition ${
                billing === "yearly"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              سنوي
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">
                -20%
              </span>
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const price = billing === "yearly" ? plan.yearly : plan.monthly;
            return (
              <div
                key={plan.name}
                className={`relative flex flex-col rounded-2xl border p-6 ${
                  plan.featured
                    ? "border-blue-500 shadow-lg ring-1 ring-blue-500"
                    : "border-slate-200"
                }`}
              >
                {plan.featured && (
                  <span className="absolute -top-3 right-6 flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-xs font-medium text-white">
                    <Sparkles className="h-3 w-3" />
                    الأكثر شعبية
                  </span>
                )}
                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                <p className="text-xs text-slate-500">{plan.description}</p>
                <p className="mt-1 text-sm text-slate-600">{plan.investors}</p>
                <div className="mt-6">
                  {price !== null ? (
                    <>
                      <p className="text-4xl font-extrabold text-slate-900">
                        ${price}
                        <span className="text-sm font-normal text-slate-500">
                          /شهر
                        </span>
                      </p>
                      {billing === "yearly" && plan.monthly && (
                        <p className="mt-1 text-xs text-emerald-600">
                          تُوفّر ${(plan.monthly - price) * 12} سنوياً
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-2xl font-extrabold text-slate-900">
                      تسعير مخصص
                    </p>
                  )}
                </div>
                <ul className="mt-6 flex-1 space-y-2 text-sm text-slate-600">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.name === "Enterprise" ? "/contact" : "/signup"}
                  className="mt-6 block"
                >
                  <Button variant={plan.variant} className="w-full">
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-slate-500">
          جميع الباقات تشمل الموافقات اليدوية وسجل التدقيق. رسوم إعداد لمرة
          واحدة: 199–999 دولاراً حسب الباقة.
        </p>
      </div>
    </section>
  );
}