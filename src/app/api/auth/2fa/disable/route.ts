export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { authenticator } from "otplib";
import { getSessionUser } from "@/lib/session";
import { readDb, writeDb } from "@/lib/db";
import { recordTwoFactorAttempt } from "@/lib/auth/two-factor-lockout";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code } = await req.json();
  if (!code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "الرمز مطلوب (6 أرقام)" }, { status: 400 });
  }

  const db = await readDb();
  const investor = (db.investors || []).find((i: any) => i.email === user.email);
  if (!investor || !investor.twoFAEnabled) {
    return NextResponse.json({ error: "2FA غير مفعّل" }, { status: 400 });
  }

  const isValid = authenticator.verify({ token: code, secret: investor.twoFASecret });
  const attempt = recordTwoFactorAttempt(investor, isValid);
  if (!attempt.valid) {
    await writeDb(db);
    return NextResponse.json(
      { error: attempt.locked ? "تم إيقاف محاولات المصادقة مؤقتاً. حاول لاحقاً." : "الرمز غير صحيح" },
      { status: attempt.locked ? 429 : 400, headers: attempt.retryAfterSeconds ? { "Retry-After": String(attempt.retryAfterSeconds) } : undefined }
    );
  }

  investor.twoFAEnabled = false;
  investor.twoFASecret = undefined;

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: investor.name || user.email,
    actorRole: user.role,
    action: "إيقاف المصادقة الثنائية",
    entityId: investor.id,
    entityName: investor.name,
    details: "تم إيقاف 2FA",
  });

  await writeDb(db);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}