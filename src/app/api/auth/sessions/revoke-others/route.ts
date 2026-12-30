export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { currentUserAgent } = await req.json().catch(() => ({}));

  const db = await readDb();
  const userHistory = (db.loginHistory || []).filter((h: any) => h.email === user.email);

  if (userHistory.length === 0) return NextResponse.json({ ok: true, removed: 0 });

  let currentSessionId: string | null = null;
  if (currentUserAgent) {
    for (const h of userHistory) {
      if (h.userAgent === currentUserAgent) { currentSessionId = h.id; break; }
    }
  }
  if (!currentSessionId) currentSessionId = userHistory[0].id;

  const removedCount = userHistory.filter((h: any) => h.id !== currentSessionId).length;

  db.loginHistory = (db.loginHistory || []).filter((h: any) => {
    if (h.email !== user.email) return true;
    return h.id === currentSessionId;
  });

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor: user.email,
    actorRole: user.role === "manager" ? "manager" : "investor",
    action: "إنهاء جميع الجلسات الأخرى",
    entityId: "sessions",
    entityName: "جميع الأجهزة",
    details: `تم إنهاء ${removedCount} جلسة من أجهزة أخرى`,
  });

  await writeDb(db);
  return NextResponse.json({ ok: true, removed: removedCount });
}