export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mutateDb } from "@/lib/db";
import { clearSessionCookies, setInvestorDeviceCookie } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  if (token.length < 32 || token.length > 200) return NextResponse.json({ error: "رابط غير صالح" }, { status: 400 });

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const deviceToken = randomBytes(32).toString("base64url");
  const deviceHash = createHash("sha256").update(deviceToken).digest("hex");
  const now = new Date().toISOString();
  let investorEmail = "";

  try {
    await mutateDb((db) => {
      const record = (db.deviceRebindTokens || []).find((x: any) => x.tokenHash === tokenHash);
      if (!record || record.usedAt || record.revokedAt || !record.expiresAt || Date.parse(record.expiresAt) <= Date.now()) {
        throw new Error("TOKEN_INVALID_OR_EXPIRED");
      }
      const investor = (db.investors || []).find((x: any) => x.id === record.investorId);
      if (!investor || investor.archived || ["inactive", "suspended", "blocked", "archived"].includes(String(investor.status || "").toLowerCase())) {
        throw new Error("INVESTOR_INACTIVE");
      }
      record.usedAt = now;
      record.usedBy = "self-confirmed";
      investor.deviceBindingHash = deviceHash;
      investor.deviceBoundAt = now;
      investor.sessionRevokedAt = now;
      investor.deviceRebindAt = now;
      investor.deviceRebindTokenId = record.id;
      investorEmail = String(investor.email || "");
      db.auditLog = db.auditLog || [];
      db.auditLog.push({
        id: `AUD-${randomUUID()}`, timestamp: now, actor: investorEmail || "investor",
        actorRole: "investor", action: "استعادة ربط الهاتف",
        entityId: investor.id, entityName: investor.name,
        details: "أكد المستثمر عملية استعادة الربط. تم إبطال الجلسات السابقة وإلزام تسجيل الدخول من الجهاز الجديد.",
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "INVESTOR_INACTIVE" ? 403 : 400;
    return NextResponse.json({ error: message === "INVESTOR_INACTIVE" ? "الحساب غير نشط" : "الرابط غير صالح أو منتهي أو سبق استخدامه" }, { status });
  }

  const response = NextResponse.json({ ok: true, redirect: "/login?deviceRebound=1" });
  setInvestorDeviceCookie(response, deviceToken, investorEmail);
  clearSessionCookies(response);
  return response;
}
