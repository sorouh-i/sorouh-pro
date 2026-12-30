export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { randomUUID } from "node:crypto";
import { appendNotification } from "@/lib/notifications";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "kyc", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const { status, reason } = body;

  if (!["verified", "rejected"].includes(status)) {
    return NextResponse.json({ error: "حالة غير صحيحة" }, { status: 400 });
  }
  if (status === "rejected" && (typeof reason !== "string" || !reason.trim())) {
    return NextResponse.json({ error: "سبب الرفض مطلوب" }, { status: 400 });
  }

  const db = await readDb();  // ✨ await
  const kyc = (db.kycDocuments || []).find((k: any) => k.id === id);
  if (!kyc) return NextResponse.json({ error: "الوثيقة غير موجودة" }, { status: 404 });

  kyc.status = status;
  kyc.reviewedAt = new Date().toISOString();
  if (status === "rejected") kyc.rejectionReason = reason.trim();

  const investor = (db.investors || []).find((i: any) => i.id === kyc.investorId);
  if (investor) {
    const otherDocs = (db.kycDocuments || []).filter((item: any) => item.investorId === investor.id && item.id !== kyc.id);
    if (status === "verified" || otherDocs.some((item: any) => item.status === "verified")) investor.kycStatus = "verified";
    else if (otherDocs.some((item: any) => item.status === "pending")) investor.kycStatus = "pending";
    else investor.kycStatus = "rejected";
  }

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: new Date().toISOString(),
    actor: user.email,
    actorRole: "manager",
    action: status === "verified" ? "توثيق هوية" : "رفض وثيقة هوية",
    entityId: investor?.id || kyc.investorId,
    entityName: investor?.name || "—",
    details: status === "verified" ? "تم قبول KYC" : reason.trim().slice(0, 1000),
  });

  if (investor) appendNotification(db, { sourceId: kyc.id, audience: "investor", investorId: investor.id, category: "security", type: "kyc", event: status, title: status === "verified" ? "تم توثيق هويتك" : "تم رفض وثيقة الهوية", description: status === "verified" ? "تم قبول مستند التحقق" : reason.trim().slice(0, 500), href: "/portal/profile", createdAt: kyc.reviewedAt });
  await writeDb(db);  // ✨ await
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}