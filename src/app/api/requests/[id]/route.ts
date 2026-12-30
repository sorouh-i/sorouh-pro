export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDbStrict, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(await hasPermission(user, "requests", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  let db;
  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[requests/[id]][GET] Database read failed:", error);
    return NextResponse.json(
      { error: "تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const request = (db.requests || []).find((r: any) => r.id === id);
  if (!request) {
    return NextResponse.json(
      { error: "الطلب غير موجود" },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const investor = (db.investors || []).find(
    (i: any) => i.id === request.investorId
  );

  // التحقق من الصلاحية: المدير أو صاحب الطلب
  if (user.role === "manager" && !(await hasPermission(user, "requests", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const isOwner = String(investor?.email || "").toLowerCase() === String(user.email || "").toLowerCase();
  if (user.role !== "manager" && !isOwner) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const auditTrail = (db.auditLog || [])
    .filter((a: any) => a.entityId === request.id)
    .sort((a: any, b: any) =>
      (a.timestamp || "").localeCompare(b.timestamp || "")
    );

  return NextResponse.json(
    { request, investor, auditTrail },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "requests", "delete"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  let db;
  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[requests/[id]][DELETE] Database read failed:", error);
    return NextResponse.json(
      { error: "تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const reqIdx = (db.requests || []).findIndex((r: any) => r.id === id);

  if (reqIdx === -1) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  const request = db.requests[reqIdx];
  const investor = (db.investors || []).find(
    (i: any) => i.id === request.investorId
  );

  if (user.role === "manager" && !(await hasPermission(user, "requests", "delete"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (user.role !== "manager" && String(investor?.email || "").toLowerCase() !== String(user.email || "").toLowerCase()) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (request.type === "deposit" || request.type === "withdraw") {
    return NextResponse.json(
      { error: "لا يمكن حذف طلب مالي؛ يجب الاحتفاظ به في سجل العمليات." },
      { status: 409 }
    );
  }
  if (request.status !== "pending") {
    return NextResponse.json({ error: "لا يمكن حذف طلب تمت معالجته" }, { status: 409 });
  }

  db.requests.splice(reqIdx, 1);

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: user.role === "manager" ? "المدير" : investor?.name || "المستثمر",
    actorRole: user.role,
    action: "حذف طلب",
    entityId: request.id,
    entityName: investor?.name || "—",
    details: `حذف طلب ${
      request.type === "withdraw"
        ? "سحب"
        : request.type === "deposit"
        ? "إيداع"
        : request.type
    }${request.amount ? ` — ${request.amount} ر.س` : ""}`,
  });

  try {
    await writeDb(db);
  } catch (error) {
    console.error("[requests/[id]][DELETE] Database write failed:", error);
    return NextResponse.json({ error: "فشل حفظ الحذف" }, { status: 503 });
  }
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}