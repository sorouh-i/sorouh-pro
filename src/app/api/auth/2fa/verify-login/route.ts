export const dynamic = "force-dynamic";
export const revalidate = 0;

import { setSessionCookies, getPendingTwoFactorCookie, clearPendingTwoFactorCookie } from "@/lib/session";
import { NextResponse } from "next/server";
import { authenticator } from "otplib";
import { readDb, writeDb } from "@/lib/db";
import { recordTwoFactorAttempt } from "@/lib/auth/two-factor-lockout";

export async function POST(req: Request) {
  const pending = await getPendingTwoFactorCookie();
  if (!pending) {
    return NextResponse.json({ error: "جلسة المصادقة الثنائية غير صالحة أو منتهية — أعد تسجيل الدخول" }, { status: 401 });
  }

  const { code } = await req.json();
  if (!code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "أدخل الرمز (6 أرقام)" }, { status: 400 });
  }

  const db = await readDb();
  const investor = (db.investors || []).find((i: any) => i.email === pending.email);
  if (!investor || !investor.twoFASecret) {
    return NextResponse.json({ error: "2FA غير مكوّن" }, { status: 400 });
  }

  const isValid = authenticator.verify({ token: code, secret: investor.twoFASecret });
  const attempt = recordTwoFactorAttempt(investor, isValid);
  await writeDb(db);
  if (!attempt.valid) {
    return NextResponse.json(
      { error: attempt.locked ? "تم إيقاف محاولات المصادقة مؤقتاً. حاول لاحقاً." : "الرمز غير صحيح" },
      { status: attempt.locked ? 429 : 401, headers: attempt.retryAfterSeconds ? { "Retry-After": String(attempt.retryAfterSeconds) } : undefined }
    );
  }

  const target = pending.role === "investor" ? "/portal/dashboard" : "/app/dashboard";
  const res = NextResponse.json({ ok: true, redirect: target, role: pending.role });
  setSessionCookies(res, { email: pending.email, role: pending.role });
  clearPendingTwoFactorCookie(res);
  return res;
}