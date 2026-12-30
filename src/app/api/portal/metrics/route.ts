export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDbStrict } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "investor") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(user, "profits", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let db;
  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[portal/metrics] Database read failed:", error);
    return NextResponse.json({ error: "تعذر الاتصال بقاعدة البيانات" }, { status: 503 });
  }

  const investor = (db.investors || []).find(
    (i: any) => i.id === user.investorId
  );
  if (!investor) return NextResponse.json({ error: "Investor not found" }, { status: 404 });
  if (investor.status === "suspended") {
    return NextResponse.json(
      { error: "suspended", reason: investor.suspensionReason || "تم تعليق حسابك من قِبل المدير." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const profits = (db.profits || []).filter((p: any) => p.investorId === investor.id);
  const requests = (db.requests || []).filter((r: any) => r.investorId === investor.id);

  // === الحسابات الأساسية ===
  const capital = Number(investor.capital || 0);
  const totalProfits = profits.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);

  // السحوبات والإيداعات المنفذة
  const withdrawn = requests
    .filter((r: any) => r.type === "withdraw" && r.status === "executed")
    .reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);

  const deposited = requests
    .filter((r: any) => r.type === "deposit" && r.status === "executed")
    .reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0);

  // [BALANCE] Only APPROVED withdrawals reserve. Pending does NOT.
  const reservedWithdrawals = requests
    .filter((r: any) => r.type === "withdraw" && r.status === "approved")
    .reduce((s: number, r: any) => s + Math.max(0, Number(r.amount) || 0), 0);

  // الرصيد الفعلي في سجل المستثمر هو مصدر الحقيقة، وليس إعادة اشتقاقه من افتراضات.
  const nav = Number(investor.balance || 0);
  const availableBalance = Math.max(0, nav - reservedWithdrawals);

  const contributedCapital = capital + deposited;
  const moic = contributedCapital > 0 ? (nav + withdrawn) / contributedCapital : 0;
  const dpi = contributedCapital > 0 ? withdrawn / contributedCapital : 0;
  const tvpi = moic;
  const roi = contributedCapital > 0 ? (totalProfits / contributedCapital) * 100 : 0;

  // لا نحسب IRR من رأس المال وتاريخ الانضمام فقط؛ يلزم سجل تدفقات نقدية مؤرخ.
  const irr: number | null = null;
  const irrNote = "غير متاح بدقة حتى يتوفر سجل كامل ومؤرخ لجميع المساهمات والتوزيعات";

  // === تحليل على مستوى الصفقة ===
  // بما أن المستثمر قد يكون لديه استثمار واحد حالياً، نعرض تفاصيله
  const investmentDeals = [
    {
      id: `DEAL-${investor.id}`,
      name: investor.portfolioName || "المحفظة الرئيسية",
      investedAt: investor.joinedAt,
      capital: capital,
      currentValue: nav,
      totalProfit: totalProfits,
      withdrawn: withdrawn,
      roi: roi,
      moic: moic,
    },
  ];

  // === التطور الشهري من سجل الأرباح وطلبات الإيداع/السحب المنفذة ===
  const monthly: Record<string, { profits: number; deposits: number; withdrawals: number }> = {};
  const ensureMonth = (month: string) => {
    if (!monthly[month]) monthly[month] = { profits: 0, deposits: 0, withdrawals: 0 };
    return monthly[month];
  };

  profits.forEach((item: any) => {
    const month = String(item.date || "").slice(0, 7);
    if (month) ensureMonth(month).profits += Number(item.amount) || 0;
  });

  requests.forEach((item: any) => {
    if (item.status !== "executed" || (item.type !== "deposit" && item.type !== "withdraw")) return;
    const eventDate = item.executedAt || item.createdAt;
    const month = String(eventDate || "").slice(0, 7);
    if (!month) return;
    const target = ensureMonth(month);
    if (item.type === "deposit") target.deposits += Number(item.amount) || 0;
    if (item.type === "withdraw") target.withdrawals += Number(item.amount) || 0;
  });

  let cumulative = capital;
  const navTimeline = Object.entries(monthly)
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([month, data]) => {
      cumulative += data.profits + data.deposits - data.withdrawals;
      return {
        month,
        nav: Math.round((cumulative + Number.EPSILON) * 100) / 100,
        profits: data.profits,
        deposits: data.deposits,
        withdrawals: data.withdrawals,
      };
    });

  const startPoint = {
    month: String(investor.joinedAt || "").slice(0, 7) || "start",
    nav: capital,
    profits: 0,
    deposits: 0,
    withdrawals: 0,
  };

  const timeline = navTimeline.length > 0
    ? [startPoint, ...navTimeline.filter((point) => point.month !== startPoint.month)]
    : [startPoint];

  return NextResponse.json(
    {
      metrics: {
        capital,
        nav,
        availableBalance,
        reservedWithdrawals,
        totalProfits,
        withdrawn,
        deposited,
        roi,
        irr,
        irrNote,
        moic,
        dpi,
        tvpi,
      },
      deals: investmentDeals,
      kycStatus: investor.kycStatus || "not_required",
      investor: {
        id: investor.id,
        name: investor.name,
        email: investor.email,
        accountVerified: investor.accountVerified === true,
        balance: nav,
      },
      availableBalance,
      reservedWithdrawals,
      allocation: [],
      nextPayout: null,
      timeline,
      timelineBasis: "سجل الأرباح وطلبات الإيداع والسحب المنفذة",
      profits,
      requests,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}