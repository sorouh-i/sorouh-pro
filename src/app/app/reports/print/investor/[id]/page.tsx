"use client";
import { useEffect, useState } from "react";
import { use } from "react";
import { Printer, ArrowRight } from "lucide-react";
import { formatSAR } from "@/lib/demo-data";

export default function PrintInvestorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/investors/${id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then(setData);
  }, [id]);

  if (!data || data.error) return <div className="p-10 text-center">جارٍ التحميل...</div>;

  const { investor, profits, requests } = data;

  return (
    <div className="mx-auto max-w-4xl bg-white p-8" dir="rtl">
      <div className="no-print mb-6 flex items-center justify-between">
        <button onClick={() => window.close()} className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
          <ArrowRight className="h-4 w-4" /> رجوع
        </button>
        <button onClick={() => window.print()} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          <Printer className="h-4 w-4" /> طباعة / حفظ PDF
        </button>
      </div>

      <div className="border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-blue-600" />
              <h1 className="text-2xl font-bold">InvestorDesk</h1>
            </div>
            <p className="mt-2 text-sm text-slate-600">تقرير أداء المستثمر</p>
          </div>
          <div className="text-left text-xs text-slate-500">
            <p>تاريخ الإصدار: {new Date().toLocaleDateString("ar-SA")}</p>
            <p>الوقت: {new Date().toLocaleTimeString("ar-SA")}</p>
          </div>
        </div>
      </div>

      {/* بطاقة المستثمر */}
      <div className="mb-6 rounded-lg border-2 border-slate-900 p-4">
        <h2 className="text-lg font-bold mb-3">بيانات المستثمر</h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-slate-500">الاسم:</span> <span className="font-medium">{investor.name}</span></div>
          <div><span className="text-slate-500">البريد:</span> <span className="font-medium">{investor.email}</span></div>
          <div><span className="text-slate-500">تاريخ الانضمام:</span> <span className="font-medium">{investor.joinedAt}</span></div>
          <div><span className="text-slate-500">الحالة:</span> <span className="font-medium">{investor.status === "active" ? "نشط" : "معلق"}</span></div>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-xs text-slate-500">الرصيد الحالي</p>
          <p className="mt-1 text-2xl font-bold">{formatSAR(investor.balance)}</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-xs text-slate-500">إجمالي الأرباح</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatSAR(investor.totalProfits)}</p>
        </div>
      </div>

      {/* الأرباح */}
      <h3 className="text-lg font-bold mb-2">سجل الأرباح</h3>
      {profits.length === 0 ? (
        <p className="text-sm text-slate-500 mb-6">لا توجد أرباح مسجّلة.</p>
      ) : (
        <table className="w-full text-sm mb-6">
          <thead className="bg-slate-100">
            <tr>
              <th className="px-3 py-2 text-right">التاريخ</th>
              <th className="px-3 py-2 text-right">المبلغ</th>
              <th className="px-3 py-2 text-right">الملاحظة</th>
            </tr>
          </thead>
          <tbody>
            {profits.map((p: any) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="px-3 py-2">{p.date}</td>
                <td className="px-3 py-2 text-emerald-700">{formatSAR(p.amount)}</td>
                <td className="px-3 py-2">{p.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* الطلبات */}
      <h3 className="text-lg font-bold mb-2">سجل الطلبات</h3>
      {requests.length === 0 ? (
        <p className="text-sm text-slate-500">لا توجد طلبات.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="px-3 py-2 text-right">التاريخ</th>
              <th className="px-3 py-2 text-right">النوع</th>
              <th className="px-3 py-2 text-right">المبلغ</th>
              <th className="px-3 py-2 text-right">الحالة</th>
              <th className="px-3 py-2 text-right">البنك / المنصة والعملة</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r: any) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="px-3 py-2">{new Date(r.createdAt).toLocaleDateString("ar-SA")}</td>
                <td className="px-3 py-2">{r.type === "withdraw" ? "سحب" : r.type === "deposit" ? "إيداع" : r.type}</td>
                <td className="px-3 py-2">{r.amount ? formatSAR(r.amount) : "—"}</td>
                <td className="px-3 py-2">{r.status === "pending" ? "معلق" : r.status === "approved" ? "معتمد" : r.status === "executed" ? "منفذ" : "مرفوض"}</td>
                <td className="px-3 py-2 text-xs">{r.payment?.destinationLogoUrl && <img src={r.payment.destinationLogoUrl} alt="" className="inline-block h-5 w-5 object-contain ml-1" />}{r.payment?.destinationName || "—"} · {r.payment?.originalCurrency || "SAR"}{r.payment?.transferReference ? ` · ${r.payment.transferReference}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="mt-8 border-t pt-4 text-center text-xs text-slate-500">
        <p>هذا التقرير صادر عن InvestorDesk — نظام إدارة علاقات المستثمرين</p>
        <p className="mt-1">© {new Date().getFullYear()} InvestorDesk. جميع الحقوق محفوظة.</p>
      </div>
    </div>
  );
}
