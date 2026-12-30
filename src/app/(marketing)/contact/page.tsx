import type { Metadata } from "next";
import { Mail, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/marketing/PageHeader";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "تواصل معنا",
  description: "اطلب عرضاً توضيحياً أو ابدأ تجربتك المجانية. نرد خلال ساعات عمل رسمية.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <main>
      <PageHeader
        title="تحدّث مع فريقنا"
        description="اطلب عرضاً توضيحياً، أو اسأل عن الباقة المناسبة. نرد خلال 24 ساعة."
      />
      <section className="bg-white px-6 py-16">
        <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-6">
            <Mail className="h-8 w-8 text-blue-600" />
            <h3 className="mt-4 font-semibold text-slate-900">البريد الإلكتروني</h3>
            <p className="mt-2 text-sm text-slate-600">hello@investordesk.example</p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <MessageCircle className="h-8 w-8 text-blue-600" />
            <h3 className="mt-4 font-semibold text-slate-900">الدعم</h3>
            <p className="mt-2 text-sm text-slate-600">support@investordesk.example</p>
          </div>
          <form className="md:col-span-2 rounded-2xl border border-slate-200 p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">الاسم</label>
              <input type="text" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">البريد الإلكتروني</label>
              <input type="email" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">رسالتك</label>
              <textarea rows={4} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" />
            </div>
            <Button type="button" className="w-full sm:w-auto">إرسال (قريباً)</Button>
          </form>
        </div>
      </section>
    </main>
  );
}