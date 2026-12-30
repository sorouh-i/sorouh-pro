import { ShieldCheck, Lock, FileCheck } from "lucide-react";

export function TrustBar() {
  return (
    <section className="border-y border-slate-200 bg-white px-6 py-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="text-sm text-slate-600">
          مصمم وفقاً لمتطلبات الشفافية والمساءلة في إدارة الأموال
        </p>
        <ul className="flex items-center gap-6 text-xs text-slate-500">
          <li className="flex items-center gap-1.5"><Lock className="h-4 w-4" /> تشفير</li>
          <li className="flex items-center gap-1.5"><FileCheck className="h-4 w-4" /> سجل تدقيق</li>
          <li className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> 2FA</li>
        </ul>
      </div>
    </section>
  );
}