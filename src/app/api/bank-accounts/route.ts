export const dynamic = "force-dynamic";
export const revalidate = 0;

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { normalizeIban, validateIban } from "@/lib/iban";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "investor") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!(await hasPermission(user, "bankAccounts", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  if (!investor) return NextResponse.json({ bankAccounts: [] });
  const all = investor.bankAccounts || [];
  return NextResponse.json(
    { bankAccounts: all.filter((item: any) => item.isActive !== false), archivedBankAccounts: all.filter((item: any) => item.isActive === false) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "investor") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!(await hasPermission(user, "bankAccounts", "create"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "بيانات الحساب غير صالحة" }, { status: 400 });
  const bankName = typeof body.bankName === "string" ? body.bankName.trim().slice(0, 120) : "";
  const accountHolder = typeof body.accountHolder === "string" ? body.accountHolder.trim().slice(0, 120) : "";
  const iban = normalizeIban(body.iban);
  if (!bankName || !accountHolder || !iban) return NextResponse.json({ error: "جميع الحقول مطلوبة" }, { status: 400 });
  if (!validateIban(iban)) return NextResponse.json({ error: "رقم IBAN غير صالح (فشل التحقق من رقم المراجعة)" }, { status: 400 });

  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  if (!investor) return NextResponse.json({ error: "Investor not found" }, { status: 404 });
  investor.bankAccounts = investor.bankAccounts || [];
  if (investor.bankAccounts.some((item: any) => normalizeIban(item.iban) === iban)) {
    return NextResponse.json({ error: "هذا الآيبان مسجّل بالفعل" }, { status: 409 });
  }

  const hasActive = investor.bankAccounts.some((item: any) => item.isActive !== false);
  const makeDefault = body.isDefault === true || !hasActive;
  if (makeDefault) investor.bankAccounts.forEach((item: any) => { item.isDefault = false; });
  const account = {
    id: `BANK-${randomUUID()}`,
    bankName,
    iban,
    accountHolder,
    isDefault: makeDefault,
    isActive: true,
    addedAt: new Date().toISOString(),
  };
  investor.bankAccounts.push(account);
  await writeDb(db);
  return NextResponse.json({ ok: true, account }, { headers: { "Cache-Control": "no-store" } });
}
