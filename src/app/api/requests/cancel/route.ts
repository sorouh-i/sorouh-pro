export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDbStrict, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { appendNotification } from "@/lib/notifications";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "requests", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "رقم الطلب مطلوب" }, { status: 400 });

  let db;
  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[requests/cancel] Database read failed:", error);
    return NextResponse.json({ error: "تعذر الاتصال بقاعدة البيانات" }, { status: 503 });
  }
  const reqIdx = (db.requests || []).findIndex((r: any) => r.id === id);
  if (reqIdx === -1) return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });

  const request = db.requests[reqIdx];
  if (request.status !== "pending") {
    return NextResponse.json({ error: "لا يمكن إلغاء طلب غير معلق" }, { status: 400 });
  }

  const investor = (db.investors || []).find((i: any) => i.id === request.investorId);
  const manager = user.role === "manager";
  if (manager && !(await hasPermission(user, "requests", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!manager && String(investor?.email || "").toLowerCase() !== String(user.email || "").toLowerCase()) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  request.status = "cancelled";
  const isInvestorCancellation = user.role !== "manager";
  appendNotification(db, { sourceId: request.id, audience: isInvestorCancellation ? "manager" : "investor", ...(!isInvestorCancellation ? { investorId: request.investorId } : {}), category: "financial", type: "status", event: "request-cancelled", title: "تم إلغاء الطلب", description: `${request.amount || 0} ر.س`, href: isInvestorCancellation ? "/app/approvals" : "/portal/requests", createdAt: new Date().toISOString() });
  request.cancelledAt = new Date().toISOString();
  request.cancelledBy = user.role === "manager" ? "المدير" : "المستثمر";

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: request.cancelledBy,
    actorRole: user.role,
    action: "إلغاء طلب",
    entityId: request.id,
    entityName: investor?.name || "—",
    details: `${request.amount ? request.amount + " ر.س" : "بدون مبلغ"}`,
  });

  try {
    await writeDb(db);
  } catch (error) {
    console.error("[requests/cancel] Database write failed:", error);
    return NextResponse.json({ error: "فشل حفظ إلغاء الطلب" }, { status: 503 });
  }
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
