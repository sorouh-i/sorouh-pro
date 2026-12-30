import type { Metadata } from "next";
import { ShieldCheck, Lock, FileCheck, KeyRound, Database, Eye } from "lucide-react";
import { PageHeader } from "@/components/marketing/PageHeader";
import { FinalCTA } from "@/components/marketing/FinalCTA";

export const metadata: Metadata = {
  title: "الأمان — تشفير، سجل تدقيق، و2FA",
  description: "بيانات مستثمريك محمية بتشفير TLS 1.3 وAES-256، مع عزل صفوف (RLS) وسجل تدقيق دائم.",
  alternates: { canonical: "/security" },
};

const items = [
  { icon: Lock, title: "تشفير أثناء النقل والسكون", desc: "TLS 1.3 لكل اتصال، وAES-256 للبيانات المخزنة." },
  { icon: KeyRound, title: "مصادقة ثنائية (2FA)", desc: "طبقة أمان إضافية لحساب المدير، مع رموز احتياطية." },
  { icon: Database, title: "عزل صفوف (RLS)", desc: "كل مدير يرى بياناته فقط. لا تسريب بين الحسابات." },
  { icon: FileCheck, title: "سجل تدقيق دائم", desc: "كل إجراء مسجل بشكل append-only، لا يُحذف ولا يُعدّل." },
  { icon: ShieldCheck, title: "نسخ احتياطي يومي", desc: "لقطات تلقائية مع فترة استبقاء 30 يوماً." },
  { icon: Eye, title: "مراقبة وامتثال", desc: "تنبيهات فورية للأنشطة غير الطبيعية، وسجلات امتثال." },
];

export default function SecurityPage() {
  return (
    <main>
      <PageHeader
        title="الأمان ليس ميزة. إنه الأساس."
        description="بيانات مستثمريك أمانة. نتعامل معها كما نتعامل مع أموالنا."
      />
      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-5xl grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => (
            <div key={i.title} className="rounded-2xl border border-slate-200 p-6">
              <i.icon className="h-8 w-8 text-blue-600" />
              <h3 className="mt-4 font-semibold text-slate-900">{i.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{i.desc}</p>
            </div>
          ))}
        </div>
      </section>
      <FinalCTA />
    </main>
  );
}