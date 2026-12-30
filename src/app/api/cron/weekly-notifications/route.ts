export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

function isoWeekKey(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = req.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const weekKey = isoWeekKey(now);
  const id = `WEEKLY-MANAGER-${weekKey}`;
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const db = await readDb();
      db.notifications = db.notifications || [];
      const existing = db.notifications.some((n: any) => n?.id === id);
      if (existing) return NextResponse.json({ ok: true, created: false, duplicate: true });

      const pendingRequests = (db.requests || []).filter((r: any) => r.status === "pending").length;
      const pendingInvestors = (db.pendingSignups || []).length;
      const pendingKyc = (db.kycDocuments || []).filter((k: any) => k.status === "pending").length;
      db.notifications.push({
        id, audience: "manager", category: "system", type: "weekly-reminder",
        title: "ملخصك الأسبوعي جاهز",
        description: `طلبات معلقة: ${pendingRequests} · تسجيلات جديدة: ${pendingInvestors} · وثائق KYC: ${pendingKyc}`,
        href: "/app/dashboard", createdAt: now.toISOString(), dedupeKey: id,
      });
      await writeDb(db);
      return NextResponse.json({ ok: true, created: true, id });
    } catch (error) {
      lastError = error;
      if (!(error instanceof Error) || !error.message.includes("DB write conflict")) break;
    }
  }
  return NextResponse.json({ error: lastError instanceof Error ? lastError.message : "Failed to create weekly notification" }, { status: 500 });
}
