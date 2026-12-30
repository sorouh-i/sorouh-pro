export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { getSessionUser } from "@/lib/session";
import { readDb, writeDb } from "@/lib/db";

/* ═════════ GET — فحص حالة 2FA الحالية للمستخدم الحالي ═════════ */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await readDb();
  const record = (db.investors || []).find(
    (i: any) =>
      (i.email || "").toLowerCase() === (user.email || "").toLowerCase()
  );

  return NextResponse.json(
    { enabled: !!record?.twoFAEnabled },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/* ═════════ POST — بدء إعداد 2FA (توليد secret + QR) ═════════ */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await readDb();

  // البحث عن سجل المستخدم (مدير أو مستثمر)
  const record = (db.investors || []).find(
    (i: any) =>
      (i.email || "").toLowerCase() === (user.email || "").toLowerCase()
  );

  if (!record) {
    return NextResponse.json({ error: "لا يوجد سجل حساب معتمد لتهيئة المصادقة الثنائية" }, { status: 404 });
  }

  // إذا كان 2FA مفعّلاً بالفعل، لا نعيد توليد secret جديد
  if (record.twoFAEnabled) {
    return NextResponse.json(
      { error: "2FA مفعّل بالفعل" },
      { status: 400 }
    );
  }

  const secret = authenticator.generateSecret();
  const otpauth = authenticator.keyuri(
    record.email,
    "InvestorDesk",
    secret
  );
  const qrDataUrl = await QRCode.toDataURL(otpauth, {
    width: 300,
    margin: 2,
  });

  // حفظ مؤقت — لم يُفعّل بعد
  record.twoFASecret = secret;
  record.twoFAEnabled = false;
  await writeDb(db);

  return NextResponse.json(
    { secret, qrCode: qrDataUrl, otpauth },
    { headers: { "Cache-Control": "no-store" } }
  );
}