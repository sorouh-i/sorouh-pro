import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { appendFinancialTransaction } from "@/lib/financial-ledger";
import { appendNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function requireManager() {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (user.role !== "manager" || !(await hasPermission(user, "profits", "access"))) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { user };
}

export async function GET() {
  const auth = await requireManager();
  if ("error" in auth) return auth.error;
  if (!(await hasPermission(auth.user, "profits", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await readDb();
  return NextResponse.json({ profits: db.profits || [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const auth = await requireManager();
  if ("error" in auth) return auth.error;
  if (!(await hasPermission(auth.user, "profits", "create"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "بيانات الربح غير صالحة" }, { status: 400 });
  }
  const investorId = typeof body.investorId === "string" ? body.investorId.trim() : "";
  const amount = Number(body.amount);
  const amountMinor = Math.round(amount * 100);
  const date = typeof body.date === "string" ? body.date : "";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "قيد ربح";
  const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";

  if (!investorId || !Number.isFinite(amount) || amountMinor <= 0 || !Number.isSafeInteger(amountMinor) || Math.abs(amount * 100 - amountMinor) > 0.000001) {
    return NextResponse.json({ error: "اختر مستثمراً وأدخل مبلغاً موجباً بدقة لا تتجاوز هللتين" }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return NextResponse.json({ error: "تاريخ قيد الربح غير صالح" }, { status: 400 });
  }
  if (idempotencyKey && (idempotencyKey.length < 16 || idempotencyKey.length > 120)) {
    return NextResponse.json({ error: "مفتاح منع التكرار غير صالح" }, { status: 400 });
  }

  const db = await readDb();
  db.profits = db.profits || [];
  if (idempotencyKey) {
    const existing = db.profits.find((item: any) => item.idempotencyKey === idempotencyKey);
    if (existing) return NextResponse.json({ ok: true, profit: existing, duplicate: true });
  }

  const investor = (db.investors || []).find((item: any) => item.id === investorId);
  if (!investor) return NextResponse.json({ error: "المستثمر غير موجود" }, { status: 404 });

  const beforeMinor = Math.round(Number(investor.balance ?? 0) * 100);
  const totalProfitsMinor = Math.round(Number(investor.totalProfits ?? 0) * 100);
  if (!Number.isSafeInteger(beforeMinor) || beforeMinor < 0 || !Number.isSafeInteger(totalProfitsMinor) || totalProfitsMinor < 0 ||
      !Number.isSafeInteger(beforeMinor + amountMinor) || !Number.isSafeInteger(totalProfitsMinor + amountMinor)) {
    return NextResponse.json({ error: "الرصيد أو إجمالي الأرباح غير صالح أو يتجاوز النطاق المالي الآمن" }, { status: 409 });
  }

  const profitId = `PRF-${randomUUID()}`;
  const newProfit = {
    id: profitId,
    idempotencyKey: idempotencyKey || `profit:${profitId}`,
    investorId,
    amount: amountMinor / 100,
    date,
    note,
  };

  try {
    appendFinancialTransaction(db, {
      investorId,
      type: "profit",
      direction: "credit",
      amount: amountMinor / 100,
      currency: "SAR",
      balanceBefore: beforeMinor / 100,
      balanceAfter: (beforeMinor + amountMinor) / 100,
      source: "profit",
      sourceId: profitId,
      actorEmail: auth.user.email,
      description: note,
    });
  } catch (error) {
    console.error("[profits][POST] Ledger validation failed:", error);
    return NextResponse.json({ error: "تعذر تسجيل الحركة المالية" }, { status: 409 });
  }

  db.profits.push(newProfit);
  appendNotification(db, { sourceId: profitId, audience: "investor", investorId: investor.id, category: "financial", type: "profit", event: "profit-added", title: "تمت إضافة أرباح جديدة", description: `${amountMinor / 100} ر.س`, href: "/portal/portfolio", createdAt: new Date().toISOString() });
  investor.totalProfits = (totalProfitsMinor + amountMinor) / 100;
  investor.balance = (beforeMinor + amountMinor) / 100;
  investor.lastActivity = "الآن";
  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: new Date().toISOString(),
    actor: auth.user.email,
    actorRole: "manager",
    action: "إضافة ربح",
    entityId: investor.id,
    entityName: investor.name || "—",
    details: `${(amountMinor / 100).toLocaleString("en-US")} ر.س — ${note}`,
  });

  await writeDb(db);
  return NextResponse.json({ ok: true, profit: newProfit }, { headers: { "Cache-Control": "no-store" } });
}
