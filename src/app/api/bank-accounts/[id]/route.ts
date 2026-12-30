export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { normalizeIban, validateIban } from "@/lib/iban";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "investor") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!(await hasPermission(user, "bankAccounts", "delete"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  if (!investor) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const account = (investor.bankAccounts || []).find((item: any) => item.id === id);
  if (!account || account.isActive === false) return NextResponse.json({ error: "الحساب غير موجود" }, { status: 404 });

  account.isActive = false;
  account.isDefault = false;
  account.archivedAt = new Date().toISOString();
  const active = (investor.bankAccounts || []).filter((item: any) => item.isActive !== false);
  if (active.length && !active.some((item: any) => item.isDefault)) active[0].isDefault = true;

  await writeDb(db);
  return NextResponse.json({ ok: true, archived: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "investor") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!(await hasPermission(user, "bankAccounts", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  if (!investor) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const account = (investor.bankAccounts || []).find((item: any) => item.id === id);
  if (!account) return NextResponse.json({ error: "الحساب غير موجود" }, { status: 404 });

  if (body.isActive === true) {
    account.isActive = true;
    delete account.archivedAt;
  } else if (body.isActive === false) {
    account.isActive = false;
    account.isDefault = false;
    account.archivedAt = new Date().toISOString();
  }

  if (body.bankName !== undefined) {
    if (typeof body.bankName !== "string" || !body.bankName.trim()) return NextResponse.json({ error: "اسم البنك مطلوب" }, { status: 400 });
    account.bankName = body.bankName.trim().slice(0, 120);
  }
  if (body.accountHolder !== undefined) {
    if (typeof body.accountHolder !== "string" || !body.accountHolder.trim()) return NextResponse.json({ error: "اسم صاحب الحساب مطلوب" }, { status: 400 });
    account.accountHolder = body.accountHolder.trim().slice(0, 120);
  }
  if (body.iban !== undefined) {
    const iban = normalizeIban(body.iban);
    if (!validateIban(iban)) return NextResponse.json({ error: "رقم IBAN غير صالح" }, { status: 400 });
    if ((investor.bankAccounts || []).some((item: any) => item.id !== id && item.isActive !== false && normalizeIban(item.iban) === iban)) {
      return NextResponse.json({ error: "هذا الآيبان مسجل لحساب آخر" }, { status: 409 });
    }
    account.iban = iban;
  }

  if (body.isDefault === true) {
    if (account.isActive === false) return NextResponse.json({ error: "لا يمكن تعيين حساب مؤرشف كافتراضي" }, { status: 409 });
    (investor.bankAccounts || []).forEach((item: any) => { item.isDefault = false; });
    account.isDefault = true;
  }

  const active = (investor.bankAccounts || []).filter((item: any) => item.isActive !== false);
  if (active.length && !active.some((item: any) => item.isDefault)) active[0].isDefault = true;
  await writeDb(db);
  return NextResponse.json({ ok: true, account }, { headers: { "Cache-Control": "no-store" } });
}
