import Link from "next/link";
import { Button } from "@/components/ui/button";

export function FinalCTA() {
  return (
    <section className="bg-blue-900 px-6 py-20">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-bold text-white md:text-4xl">
          كل قرش يمرّ بموافقتك. ابدأ اليوم.
        </h2>
        <p className="mt-4 text-blue-100">
          جرّب InvestorDesk مجاناً لمدة 14 يوماً. لا بطاقة ائتمان. لا التزام. فقط نظام احترافي لإدارة مستثمريك.
        </p>
        <div className="mt-8 flex justify-center">
          <Link href="/signup">
            <Button size="lg">ابدأ تجربتك المجانية</Button>
          </Link>
        </div>
        <p className="mt-4 text-sm text-blue-200">
          أو تحدث مع فريقنا:{" "}
          <Link href="/contact" className="underline hover:text-white">تواصل معنا</Link>
        </p>
      </div>
    </section>
  );
}