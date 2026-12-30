import { Users, UserCheck, ArrowRightLeft } from "lucide-react";

export function Solution() {
  return (
    <section className="bg-white px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-slate-900 md:text-4xl">
          منصة واحدة. واجهتان. كل شيء تحت سيطرتك.
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-slate-600">
          InvestorDesk تفصل بين من يرى ومن يقرر. المستثمر يرى محفظته، أرباحه، وحالة طلباته — بشفافية كاملة. أنت ترى كل شيء، وتوافق على كل حركة، وتضيف كل ربح.
        </p>
        <div className="mt-12 flex flex-col items-center justify-center gap-4 md:flex-row">
          <div className="w-full max-w-xs rounded-2xl border-2 border-blue-200 bg-blue-50 p-6 text-center md:w-auto">
            <Users className="mx-auto h-10 w-10 text-blue-600" />
            <h3 className="mt-3 font-bold text-slate-900">لوحة المدير</h3>
            <p className="mt-1 text-xs text-slate-600">يقرر ويوافق</p>
          </div>
          <ArrowRightLeft className="h-8 w-8 rotate-90 text-slate-400 md:rotate-0" />
          <div className="w-full max-w-xs rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6 text-center md:w-auto">
            <UserCheck className="mx-auto h-10 w-10 text-emerald-600" />
            <h3 className="mt-3 font-bold text-slate-900">بوابة المستثمر</h3>
            <p className="mt-1 text-xs text-slate-600">يرى ويتابع</p>
          </div>
        </div>
      </div>
    </section>
  );
}