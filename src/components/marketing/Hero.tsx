import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-blue-50 px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl md:text-6xl">
          مستثمروك في جيبك — وأنت من يفتح كل باب
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base text-slate-600 sm:text-lg md:text-xl">
          نظام واحد يضع كل مستثمريك في لوحة تحكم واحدة: تضيف الأرباح، توافق على السحب والإيداع، وكل طلب يمرّ بموافقتك — مع سجل لا يُمحى لكل حركة.
        </p>
        <ul className="mx-auto mt-8 flex flex-col items-center justify-center gap-2 text-sm text-slate-600 sm:flex-row sm:gap-6">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            بوابة مستثمر احترافية
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            موافقة يدوية على كل طلب
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            إشعارات فورية وسجل تدقيق
          </li>
        </ul>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/signup" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto">
              جرّب مجاناً لمدة 14 يوماً
            </Button>
          </Link>
          <Link href="/contact" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              اطلب عرضاً توضيحياً
            </Button>
          </Link>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          بدون بطاقة ائتمان. إلغاء في أي وقت.
        </p>
      </div>
    </section>
  );
}