export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const db = await readDb();

  const idx = (db.loginHistory || []).findIndex((h: any) => h.id === id && h.email === user.email);
  if (idx === -1) return NextResponse.json({ error: "الجلسة غير موجودة" }, { status: 404 });

  const removed = db.loginHistory[idx];
  db.loginHistory.splice(idx, 1);

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor: user.email,
    actorRole: user.role === "manager" ? "manager" : "investor",
    action: "إنهاء جلسة جهاز",
    entityId: removed.id,
    entityName: `${removed.ip}`,
    details: `تم إنهاء الجلسة من ${removed.ip}`,
  });

  await writeDb(db);
  return NextResponse.json({ ok: true });
}