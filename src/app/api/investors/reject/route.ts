import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "investors", "reject"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 1000) : "";
  if (!id) return NextResponse.json({ error: "رقم طلب التسجيل مطلوب" }, { status: 400 });

  const db = await readDb();
  const index = (db.pendingSignups || []).findIndex((item: any) => item.id === id);
  if (index < 0) return NextResponse.json({ error: "طلب التسجيل غير موجود أو تمت معالجته" }, { status: 404 });
  const rejected = db.pendingSignups[index];
  db.pendingSignups.splice(index, 1);
  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: new Date().toISOString(),
    actor: user.email,
    actorRole: "manager",
    action: "رفض طلب انضمام مستثمر",
    entityId: rejected.id,
    entityName: rejected.name || rejected.email,
    details: reason || "لم يتم تقديم سبب",
  });
  await writeDb(db);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
