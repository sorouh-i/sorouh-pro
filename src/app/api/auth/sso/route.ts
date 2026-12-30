export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";

/**
 * This endpoint previously trusted a caller-supplied email and issued a session
 * without verifying an OAuth/OIDC token. It must remain closed until a real
 * provider callback and server-side token verification are implemented.
 */
export async function POST() {
  return NextResponse.json(
    { error: "تسجيل الدخول الموحد غير مهيأ للتحقق الآمن حالياً. استخدم تسجيل الدخول بكلمة المرور." },
    { status: 501, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
