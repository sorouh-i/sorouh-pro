export const dynamic = "force-dynamic";
export const revalidate = 0;

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { appendFinancialTransaction } from "@/lib/financial-ledger";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "investors", "approve")))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== "string") {
    return NextResponse.json({ error: "طلب الموافقة غير صالح" }, { status: 400 });
  }

  const id = body.id.trim();
  const capital = Number(body.initialCapital ?? 0);
  const capitalMinor = Math.round(capital * 100);

  if (
    !Number.isFinite(capital) ||
    capital < 0 ||
    !Number.isSafeInteger(capitalMinor) ||
    Math.abs(capital * 100 - capitalMinor) > 0.000001
  ) {
    return NextResponse.json({ error: "رأس المال الافتتاحي غير صالح" }, { status: 400 });
  }

  const db = await readDb();
  const index = (db.pendingSignups || []).findIndex((item: any) => item.id === id);
  if (index === -1)
    return NextResponse.json({ error: "الطلب غير موجود أو تمت معالجته مسبقاً" }, { status: 404 });

  const pending = db.pendingSignups[index];

  if (
    pending.emailVerificationPending === true &&
    pending.emailVerified !== true &&
    pending.invited !== true
  ) {
    return NextResponse.json({ error: "يجب تأكيد البريد الإلكتروني قبل اعتماد الحساب." }, { status: 403 });
  }

  const email = String(pending.email || "").trim().toLowerCase();
  if (!email || (db.investors || []).some((item: any) => String(item.email || "").toLowerCase() === email)) {
    return NextResponse.json({ error: "يوجد حساب مستثمر مسجل بهذا البريد بالفعل" }, { status: 409 });
  }

  // العملة المختارة عند إنشاء الدعوة/الطلب (وإلا SAR افتراضياً)
  const rawCurrency =
    body?.currency ?? pending.currency ?? pending.investorCurrency ?? "SAR";
  const currency =
    typeof rawCurrency === "string" && rawCurrency.trim()
      ? rawCurrency.trim().toUpperCase()
      : "SAR";

  const investorId = `INV-${randomUUID()}`;
  const newInvestor = {
    id: investorId,
    name: pending.name,
    email,
    phone: pending.phone,
    passwordHash: pending.passwordHash,
    status: "active",
    currency,
    permissions: pending.permissions || undefined,
    capital: capitalMinor / 100,
    balance: capitalMinor / 100,
    totalProfits: 0,
    joinedAt: new Date().toISOString(),
    lastActivity: "الآن",
    kycStatus: "not_required",
  };

  if (capitalMinor > 0) {
    try {
      appendFinancialTransaction(db, {
        investorId,
        type: "opening_capital",
        direction: "credit",
        amount: capitalMinor / 100,
        currency,
        balanceBefore: 0,
        balanceAfter: capitalMinor / 100,
        source: "signup-approval",
        sourceId: id,
        actorEmail: user.email,
        description: "رأس مال افتتاحي عند اعتماد المستثمر",
      });
    } catch (error) {
      console.error("[investors/approve] Opening capital ledger failed:", error);
      return NextResponse.json({ error: "تعذر تسجيل رأس المال الافتتاحي" }, { status: 409 });
    }
  }

  db.investors = db.investors || [];
  db.investors.push(newInvestor);
  db.pendingSignups.splice(index, 1);

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: new Date().toISOString(),
    actor: user.email,
    actorRole: "manager",
    action: "تفعيل حساب مستثمر",
    entityId: newInvestor.id,
    entityName: newInvestor.name,
    details: `رأس مال افتتاحي: ${capitalMinor / 100} ${currency}`,
  });

  await writeDb(db);
  return NextResponse.json({ ok: true, investor: newInvestor }, { headers: { "Cache-Control": "no-store" } });
}
