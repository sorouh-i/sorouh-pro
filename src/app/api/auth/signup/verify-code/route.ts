import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { mutateDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function normalizeEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);

  if (!/^[^\s@]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email)) {
    return NextResponse.json({ error: "البريد الإلكتروني غير صحيح." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data?.user;
  if (error || !user?.id || !user.email) {
    return NextResponse.json({ error: "انتهت جلسة التحقق. أعد إدخال الرمز المرسل إلى بريدك." }, { status: 401 });
  }
  if (normalizeEmail(user.email) !== email) {
    return NextResponse.json({ error: "البريد لا يطابق الحساب الذي تم التحقق منه." }, { status: 403 });
  }
  if (!user.email_confirmed_at) {
    return NextResponse.json({ error: "لم يؤكد مزود البريد ملكية هذا البريد بعد." }, { status: 403 });
  }

  try {
    await mutateDb((fresh) => {
      const rows = fresh.pendingSignups || [];
      const pending = rows.find((row) =>
        normalizeEmail(row.email) === email && String(row.supabaseUserId || "") === user.id
      );

      if (!pending) {
        throw new Error("لا يوجد طلب تسجيل مرتبط بحساب التحقق هذا.");
      }
      if (pending.emailVerified === true && pending.emailVerificationPending !== true) {
        return; // Idempotent retry after a successful verification.
      }
      if (pending.emailVerificationPending !== true || pending.invited === true) {
        throw new Error("حالة طلب التسجيل لا تسمح بهذا التحقق.");
      }

      pending.emailVerified = true;
      pending.emailVerificationPending = false;
      pending.emailVerifiedAt = new Date().toISOString();
      pending.supabaseUserId = user.id;
    });
  } catch (writeError) {
    console.error("[auth/signup/verify-code] Pending signup confirmation failed:", writeError);
    return NextResponse.json({ error: "تعذر ربط التحقق بطلب التسجيل. أعد المحاولة أو تواصل مع الإدارة." }, { status: 409 });
  }

  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.json({ ok: true, redirect: "/signup/verified" });
}
