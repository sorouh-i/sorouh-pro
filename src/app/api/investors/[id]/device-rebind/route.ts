export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mutateDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "investors", "create"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
  const recordId = `DEVICE-REBIND-${randomUUID()}`;

  let investorName = "";
  await mutateDb((db) => {
    const investor = (db.investors || []).find((x: any) => x.id === id);
    if (!investor) throw new Error("INVESTOR_NOT_FOUND");
    if (investor.archived || ["inactive", "suspended", "blocked", "archived"].includes(String(investor.status || "").toLowerCase())) {
      throw new Error("INVESTOR_INACTIVE");
    }
    investorName = investor.name;
    db.deviceRebindTokens = db.deviceRebindTokens || [];
    for (const old of db.deviceRebindTokens) {
      if (old.investorId === id && !old.usedAt && !old.revokedAt) old.revokedAt = createdAt;
    }
    db.deviceRebindTokens.push({
      id: recordId, investorId: id, tokenHash, createdAt, expiresAt,
      createdBy: user.email, usedAt: null, revokedAt: null, maxUses: 1,
    });
    db.auditLog = db.auditLog || [];
    db.auditLog.push({
      id: `AUD-${randomUUID()}`, timestamp: createdAt, actor: user.email, actorRole: "manager",
      action: "إصدار رابط استعادة ربط الهاتف", entityId: investor.id, entityName: investor.name,
      details: "رابط مؤقت صالح لمدة 15 دقيقة، استخدام واحد. الرابط السابق أُبطل.",
    });
  });

  return NextResponse.json({
    ok: true,
    expiresAt,
    url: `/device-rebind/${token}`,
    investorName,
  }, { headers: { "Cache-Control": "no-store" } });
}
