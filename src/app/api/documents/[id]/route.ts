export const dynamic = "force-dynamic";
export const revalidate = 0;

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "documents", "delete"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const db = await readDb();
  const doc = (db.documents || []).find((item: any) => item.id === id);
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (doc.archived === true) return NextResponse.json({ ok: true, archived: true, duplicate: true });

  doc.archived = true;
  doc.archivedAt = new Date().toISOString();
  doc.archivedBy = user.email;
  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: new Date().toISOString(),
    actor: user.email,
    actorRole: "manager",
    action: "أرشفة مستند",
    entityId: doc.id,
    entityName: doc.title || doc.fileName,
    details: "تمت أرشفة المستند مع الاحتفاظ بالملف والسجل",
  });
  await writeDb(db);
  return NextResponse.json({ ok: true, archived: true }, { headers: { "Cache-Control": "no-store" } });
}


export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "documents", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (body.archived !== false) return NextResponse.json({ error: "طلب الاستعادة غير صالح" }, { status: 400 });
  const db = await readDb();
  const doc = (db.documents || []).find((item: any) => item.id === id);
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (doc.archived !== true) return NextResponse.json({ ok: true, duplicate: true });
  doc.archived = false;
  delete doc.archivedAt;
  delete doc.archivedBy;
  db.auditLog = db.auditLog || [];
  db.auditLog.push({ id: `AUD-${randomUUID()}`, timestamp: new Date().toISOString(), actor: user.email, actorRole: "manager", action: "استعادة مستند", entityId: doc.id, entityName: doc.title || doc.fileName, details: "تمت استعادة المستند" });
  await writeDb(db);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
